package congnghephanmem.backend.dto.request;

import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.annotation.Nulls;

import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.Optional;

public class UpdateResidentRequest {
    @JsonSetter(nulls = Nulls.FAIL)
    @Size(max = 100)
    @Pattern(regexp = "(?s).*\\S.*")
    public String fullName;

    @JsonSetter(nulls = Nulls.FAIL)
    @Pattern(regexp = "[0-9]{12}")
    public String cccd;

    @JsonSetter(nulls = Nulls.FAIL)
    public LocalDate dob;

    @JsonSetter(nulls = Nulls.FAIL)
    @Pattern(regexp = "MALE|FEMALE|OTHER")
    public String gender;

    public Optional<@Size(max = 20) String> phone;
    public Optional<@Size(max = 100) String> occupation;
}
