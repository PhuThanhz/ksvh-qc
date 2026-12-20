package vn.ksvh.qc.user.api;

import java.util.Collection;
import java.util.Map;

/** Tra cứu vai trò cho module khác. */
public interface RoleLookupApi {

    /** Id null hoặc không tồn tại thì không có trong kết quả. */
    Map<Long, RoleRef> findRefs(Collection<Long> ids);
}
