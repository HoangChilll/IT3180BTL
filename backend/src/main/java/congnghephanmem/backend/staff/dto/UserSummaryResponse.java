package congnghephanmem.backend.staff.dto;

public record UserSummaryResponse(
        Long id, String username, String fullName, String roleCode, String status) {}
