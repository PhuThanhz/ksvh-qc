package vn.ksvh.qc.notification.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import vn.ksvh.qc.notification.push.PushProperties;
import vn.ksvh.qc.notification.telegram.TelegramProperties;

@Configuration
@EnableAsync
@EnableConfigurationProperties({NotificationProperties.class, PushProperties.class, TelegramProperties.class})
public class NotificationConfiguration {
}
