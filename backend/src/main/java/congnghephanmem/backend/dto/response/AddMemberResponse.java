package congnghephanmem.backend.dto.response;

public record AddMemberResponse(
        long householdBookId, MemberResponse member, ResidentResponse resident) {}
