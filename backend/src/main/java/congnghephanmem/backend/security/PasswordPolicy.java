package congnghephanmem.backend.security;

/** Quy tắc mật khẩu chung cho tạo tài khoản (A04) và đổi mật khẩu: 8–128 ký tự, có cả chữ và số. */
public final class PasswordPolicy {
    private PasswordPolicy() {}

    public static boolean accepts(String password) {
        return password.length() >= 8
                && password.length() <= 128
                && password.codePoints().anyMatch(Character::isLetter)
                && password.codePoints().anyMatch(Character::isDigit);
    }
}
