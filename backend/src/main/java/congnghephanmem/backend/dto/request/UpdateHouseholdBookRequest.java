package congnghephanmem.backend.dto.request;

import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.annotation.Nulls;

import jakarta.validation.constraints.*;

import java.time.LocalDate;

public class UpdateHouseholdBookRequest {
    @JsonSetter(nulls = Nulls.FAIL)
    @Size(max = 40)
    @Pattern(regexp = "(?s).*\\S.*")
    public String bookNo;

    @JsonSetter(nulls = Nulls.FAIL)
    public LocalDate issuedOn;

    @JsonSetter(nulls = Nulls.FAIL)
    public LocalDate closedOn;
}
