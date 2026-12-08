package congnghephanmem.backend.controller;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.NoSuchElementException;

@RestControllerAdvice(assignableTypes = {AdminUserController.class, ResidencyController.class})
public class DirectoryErrors {
    @ExceptionHandler(NoSuchElementException.class)
    public ProblemDetail missing() {
        return ProblemDetail.forStatus(HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail constraint(DataIntegrityViolationException ex) {
        if (ex.getMostSpecificCause() instanceof java.sql.SQLException sql
                && sql.getErrorCode() == 1062)
            return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Duplicate record");
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST, "Record violates a data constraint");
    }
}
