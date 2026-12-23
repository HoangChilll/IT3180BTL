package congnghephanmem.backend.enums;

/** Loại hóa đơn thu hộ. */
public enum UtilityType {
    ELECTRICITY("Tiền điện"),
    WATER("Tiền nước"),
    INTERNET("Tiền internet");

    private final String label;

    UtilityType(String label) {
        this.label = label;
    }

    /** Tên hiển thị trên công nợ và phiếu thu. */
    public String label() {
        return label;
    }
}
