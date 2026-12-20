package vn.ksvh.qc.shared.web;

import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Nulls;
import jakarta.persistence.criteria.Order;
import jakarta.persistence.criteria.Root;
import org.hibernate.query.criteria.HibernateCriteriaBuilder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.BiFunction;

/**
 * Các khoá sắp xếp của một API danh sách, gồm cả khoá không phải cột của bảng chính
 * (tên nhà hàng, tên chuyên viên, điểm, trạng thái theo thứ tự quy trình...).
 * Giá trị trống luôn nằm cuối; trùng giá trị thì bản ghi mới đứng trước để phân trang không nhảy dòng.
 */
public final class SortKeys<T> {

    @FunctionalInterface
    public interface Key<T> {
        Expression<?> of(Root<T> root, HibernateCriteriaBuilder cb);
    }

    private final Map<String, Key<T>> keys = new LinkedHashMap<>();

    /** Sắp xếp thẳng theo các trường cùng tên của entity. */
    public SortKeys<T> fields(String... names) {
        for (String name : names) {
            keys.put(name, (root, cb) -> root.get(name));
        }
        return this;
    }

    public SortKeys<T> key(String name, Key<T> key) {
        keys.put(name, key);
        return this;
    }

    /** Sắp xếp theo câu SQL con; mỗi dấu ? lần lượt là một trường của entity. Dùng cho dữ liệu chỉ có id ở bảng chính. */
    public SortKeys<T> sql(String name, Class<?> type, String sql, String... fields) {
        return key(name, (root, cb) -> {
            Expression<?>[] args = new Expression<?>[fields.length];
            for (int i = 0; i < fields.length; i++) {
                args[i] = root.get(fields[i]);
            }
            return cb.sql(sql, type, args);
        });
    }

    /** Sắp xếp enum theo thứ tự khai báo (thứ tự quy trình), không theo bảng chữ cái. */
    public <E extends Enum<E>> SortKeys<T> rank(String field, Class<E> type) {
        return key(field, (root, cb) -> {
            var rank = cb.<Integer>selectCase();
            for (E value : type.getEnumConstants()) {
                rank = rank.when(cb.equal(root.get(field), value), value.ordinal());
            }
            return rank.otherwise(type.getEnumConstants().length);
        });
    }

    /** Tìm một trang theo điều kiện và cách sắp xếp client yêu cầu; ném 400 nếu khoá sắp xếp không được hỗ trợ. */
    public Page<T> search(Specification<T> spec, Pageable pageable, BiFunction<Specification<T>, Pageable, Page<T>> finder) {
        Sort sort = Pageables.restrictSort(pageable, keys.keySet()).getSort();
        Specification<T> ordered = spec.and((root, query, cb) -> {
            if (query != null) {
                List<Order> orders = new ArrayList<>();
                for (Sort.Order o : sort) {
                    Expression<?> value = keys.get(o.getProperty()).of(root, (HibernateCriteriaBuilder) cb);
                    orders.add(o.isAscending() ? cb.asc(value, Nulls.LAST) : cb.desc(value, Nulls.LAST));
                }
                orders.add(cb.desc(root.get("id")));
                query.orderBy(orders);
            }
            return null;
        });
        return finder.apply(ordered, PageRequest.of(pageable.getPageNumber(), pageable.getPageSize()));
    }
}
