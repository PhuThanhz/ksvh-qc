package vn.ksvh.qc.employee.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.ksvh.qc.shared.persistence.BaseEntity;

/** Chức danh (danh mục 3). Cột default_role_id trong DB không còn dùng. */
@Entity
@Table(name = "job_titles")
@Getter
@Setter
@NoArgsConstructor
public class JobTitle extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 30)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false)
    private boolean active = true;
}
