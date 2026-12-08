package congnghephanmem.backend.service;

import congnghephanmem.backend.entity.*;
import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import java.io.*;
import org.springframework.http.*;

public final class ResidencyExports {
    private ResidencyExports() {}

    static ResponseEntity<byte[]> attachment(String filename,String type,byte[] bytes) {
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(type))
                .header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename(filename).build().toString())
                .body(bytes);
    }

    public static ResponseEntity<byte[]> declaration(ResidencyEvent e,Resident r,Apartment a) {
        var output=new ByteArrayOutputStream();
        try (var document=new Document(PageSize.A4,50,50,55,50)) {
            PdfWriter.getInstance(document,output);
            document.open();
            var face=BaseFont.createFont("liberation/LiberationSans-Regular.ttf",BaseFont.IDENTITY_H,true);
            var body=new Font(face,12);
            String title=e.eventType.equals("ABSENT") ? "PHIẾU KHAI BÁO TẠM VẮNG" : "PHIẾU KHAI BÁO TẠM TRÚ";
            document.add(new Paragraph(title,new Font(face,18,Font.BOLD)));
            document.add(new Paragraph("Số phiếu: "+e.id,body));
            document.add(new Paragraph("Họ và tên: "+r.fullName,body));
            document.add(new Paragraph("CCCD: "+r.cccd+"     Căn hộ: "+a.code,body));
            document.add(new Paragraph("Từ ngày: "+e.fromDate+"     Đến ngày: "+(e.toDate==null ? "Chưa xác định" : e.toDate),body));
            document.add(new Paragraph("Lý do: "+e.reason,body));
            document.add(new Paragraph("Ngày ghi nhận: "+e.createdAt.toLocalDate()+"     Cán bộ ghi nhận: "+e.recordedBy,body));
            document.add(new Paragraph("Người khai (ký và ghi rõ họ tên)",body));
        } catch (IOException ex) { throw new UncheckedIOException(ex); }
        return attachment("declaration-"+e.id+".pdf","application/pdf",output.toByteArray());
    }
}
