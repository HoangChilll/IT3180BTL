package congnghephanmem.backend.residency.dto;

public record AddMemberResponse(
        long householdBookId, MemberResponse member, ResidentResponse resident) {}
