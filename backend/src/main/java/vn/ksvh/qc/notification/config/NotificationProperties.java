package vn.ksvh.qc.notification.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.notification")
public record NotificationProperties(Mail mail) {
    public NotificationProperties {
        if (mail == null) mail = new Mail(false, "noreply@ksvh.vn", "Hệ Thống KSVH QC");
    }

    public record Mail(
            boolean enabled,
            String fromAddress,
            String fromName
    ) {}
}
