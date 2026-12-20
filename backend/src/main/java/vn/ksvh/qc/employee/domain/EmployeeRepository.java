package vn.ksvh.qc.employee.domain;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface EmployeeRepository extends JpaRepository<Employee, Long>, JpaSpecificationExecutor<Employee> {

    boolean existsByEmployeeCodeIgnoreCase(String code);

    boolean existsByEmployeeCodeIgnoreCaseAndIdNot(String code, Long id);

    boolean existsByUserId(Long userId);

    boolean existsByUserIdAndIdNot(Long userId, Long id);

    Optional<Employee> findByEmployeeCodeIgnoreCase(String code);

    Optional<Employee> findByUserId(Long userId);

    long countByJobTitleId(Long jobTitleId);

    /** Số nhân viên theo từng chức danh: mỗi phần tử [jobTitleId, count]. */
    @Query("select e.jobTitleId, count(e) from Employee e where e.jobTitleId in :ids group by e.jobTitleId")
    List<Object[]> countByJobTitles(Collection<Long> ids);

    List<Employee> findByUserIdIn(Collection<Long> userIds);
}
