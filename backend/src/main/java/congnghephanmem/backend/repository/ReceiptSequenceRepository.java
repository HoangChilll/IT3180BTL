package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.ReceiptSequence;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReceiptSequenceRepository extends JpaRepository<ReceiptSequence, LocalDate> {

    /**
     * Tạo bộ đếm cho kỳ nếu chưa có. Không dùng INSERT IGNORE: khi dòng đã tồn tại, lệnh đó chỉ giữ khóa chia sẻ,
     * nên hai giao dịch cùng xin khóa ghi ở bước sau sẽ deadlock. ON DUPLICATE KEY UPDATE giữ khóa ghi ngay từ đầu.
     */
    @Modifying
    @Query(
            value = "INSERT INTO receipt_sequences(period, `last_value`) VALUES (:p, 0) "
                    + "ON DUPLICATE KEY UPDATE `last_value` = `last_value`",
            nativeQuery = true)
    void insertIfAbsent(@Param("p") LocalDate p);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT rs FROM ReceiptSequence rs WHERE rs.period = :period")
    Optional<ReceiptSequence> findLockedByPeriod(@Param("period") LocalDate period);
}
