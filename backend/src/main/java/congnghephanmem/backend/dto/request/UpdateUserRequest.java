package congnghephanmem.backend.dto.request;

import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.annotation.Nulls;

import jakarta.validation.constraints.*;

import java.util.Optional;

public class UpdateUserRequest {
    @JsonSetter(nulls = Nulls.FAIL)
    @Size(max = 100)
    @Pattern(regexp = "(?s).*\\S.*")
    public String fullName;

    @JsonSetter(nulls = Nulls.FAIL)
    @Size(max = 32)
    @Pattern(regexp = "(?s).*\\S.*")
    public String roleCode;

    public Optional<@Size(max = 254) String> email;
    public Optional<@Size(max = 20) String> phone;
}
