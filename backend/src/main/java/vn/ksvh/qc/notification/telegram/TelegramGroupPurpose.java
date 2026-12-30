package vn.ksvh.qc.notification.telegram;

public enum TelegramGroupPurpose {
    ASSIGNMENT("KSVH Phân công"),
    APPROVAL("KSVH Phê duyệt"),
    REMEDIATION("KSVH Khắc phục");

    private final String label;

    TelegramGroupPurpose(String label) {
        this.label = label;
    }

    String label() {
        return label;
    }
}
