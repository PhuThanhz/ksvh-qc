package vn.ksvh.qc.user.dev;

import lombok.extern.slf4j.Slf4j;
import org.flywaydb.core.api.MigrationInfo;
import org.flywaydb.core.api.callback.Callback;
import org.flywaydb.core.api.callback.Context;
import org.flywaydb.core.api.callback.Event;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

/**
 * Migration dữ liệu mẫu dev ({@code db/dev-seed-migration}) tra tài khoản thử theo username (admin, inspector…),
 * nhưng {@link DataInitializer} chỉ tạo tài khoản SAU khi Flyway chạy xong → DB mới bị lỗi NOT NULL.
 * Callback này tạo các tài khoản {@code app.seed.users} còn thiếu ngay trước migration mẫu đầu tiên.
 * DB dev đã có tài khoản (hoặc đã chạy hết migration mẫu) → không làm gì.
 */
@Slf4j
@Component
@Profile("dev")
@EnableConfigurationProperties(SeedProperties.class)
class DevSeedUsersFlywayCallback implements Callback {

    /** Thư mục chứa migration dữ liệu mẫu, khai báo thêm vào spring.flyway.locations trong application-dev.yml. */
    static final String DEV_SEED_LOCATION = "dev-seed-migration";

    private final SeedProperties props;
    /** Cùng cấu hình với bean PasswordEncoder của SecurityConfig; tự tạo để Flyway không phụ thuộc cấu hình bảo mật. */
    private final PasswordEncoder passwordEncoder = PasswordEncoderFactories.createDelegatingPasswordEncoder();
    private boolean handled;

    DevSeedUsersFlywayCallback(SeedProperties props) {
        this.props = props;
    }

    @Override
    public boolean supports(Event event, Context context) {
        return event == Event.BEFORE_EACH_MIGRATE && !handled && isDevSeedMigration(context.getMigrationInfo());
    }

    @Override
    public boolean canHandleInTransaction(Event event, Context context) {
        return true;
    }

    @Override
    public void handle(Event event, Context context) {
        if (handled || !isDevSeedMigration(context.getMigrationInfo())) {
            return;
        }
        handled = true;
        List<SeedProperties.SeedUser> users = props.users() == null ? List.of() : props.users();
        try {
            Connection conn = context.getConnection();
            for (SeedProperties.SeedUser seed : users) {
                createIfMissing(conn, seed);
            }
        } catch (SQLException e) {
            throw new IllegalStateException("Không tạo được tài khoản thử trước migration dữ liệu mẫu", e);
        }
    }

    @Override
    public String getCallbackName() {
        return "DevSeedUsers";
    }

    private static boolean isDevSeedMigration(MigrationInfo info) {
        return info != null && info.getPhysicalLocation() != null && info.getPhysicalLocation().contains(DEV_SEED_LOCATION);
    }

    private void createIfMissing(Connection conn, SeedProperties.SeedUser seed) throws SQLException {
        try (PreparedStatement exists = conn.prepareStatement("SELECT 1 FROM users WHERE username = ?")) {
            exists.setString(1, seed.username());
            try (ResultSet rs = exists.executeQuery()) {
                if (rs.next()) {
                    return;
                }
            }
        }

        long userId;
        try (PreparedStatement insert = conn.prepareStatement(
                "INSERT INTO users (username, password_hash, full_name) VALUES (?, ?, ?) RETURNING id")) {
            insert.setString(1, seed.username());
            insert.setString(2, passwordEncoder.encode(seed.password()));
            insert.setString(3, seed.fullName());
            try (ResultSet rs = insert.executeQuery()) {
                rs.next();
                userId = rs.getLong(1);
            }
        }

        for (String roleCode : seed.roles()) {
            try (PreparedStatement grant = conn.prepareStatement(
                    "INSERT INTO user_roles (user_id, role_id) SELECT ?, id FROM roles WHERE code = ? ON CONFLICT DO NOTHING")) {
                grant.setLong(1, userId);
                grant.setString(2, roleCode);
                if (grant.executeUpdate() == 0) {
                    log.warn("Tài khoản dev '{}': chưa có vai trò {} trong DB, bỏ qua", seed.username(), roleCode);
                }
            }
        }
        log.info("Đã tạo tài khoản dev '{}' trước migration dữ liệu mẫu", seed.username());
    }
}
