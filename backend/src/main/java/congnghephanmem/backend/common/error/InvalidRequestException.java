package congnghephanmem.backend.common.error;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public class InvalidRequestException extends ResponseStatusException {
    public InvalidRequestException(String field) {
        super(HttpStatus.BAD_REQUEST, ErrorLabels.invalid(field));
    }
}
