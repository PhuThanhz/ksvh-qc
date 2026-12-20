package vn.ksvh.qc.employee.domain;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface JobTitleRepository extends JpaRepository<JobTitle, Long>, JpaSpecificationExecutor<JobTitle> {

    Optional<JobTitle> findByCodeIgnoreCase(String code);

    Optional<JobTitle> findByNameIgnoreCase(String name);

    long countByCodeStartingWithIgnoreCase(String prefix);
}
