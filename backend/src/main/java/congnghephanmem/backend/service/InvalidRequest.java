package congnghephanmem.backend.service;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

final class InvalidRequest {
    private InvalidRequest() {}

    static ResponseStatusException bad(String field) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid " + field);
    }
}
