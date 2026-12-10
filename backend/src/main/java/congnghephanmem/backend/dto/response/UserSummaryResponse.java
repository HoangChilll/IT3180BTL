package congnghephanmem.backend.dto.response;

public record UserSummaryResponse(
        Long id, String username, String fullName, String roleCode, String status) {}
