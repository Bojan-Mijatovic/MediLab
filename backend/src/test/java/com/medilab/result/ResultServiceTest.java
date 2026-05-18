package com.medilab.result;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.medilab.common.ConflictException;
import com.medilab.order.OrderStatus;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class ResultServiceTest {

    @Autowired
    ResultService service;

    private static ResultEntry entry(String code, String value) {
        return new ResultEntry(code, new BigDecimal(value));
    }

    private static ResultSheet.Row row(ResultSheet sheet, String code) {
        return sheet.rows().stream().filter(r -> r.examCode().equals(code)).findFirst().orElseThrow();
    }

    @Test
    void roundsToTheDecimalsOfTheCatalog() {
        ResultSheet sheet = service.save("RL-2026-00060", List.of(entry("K", "4.26")));
        assertThat(row(sheet, "K").value()).isEqualByComparingTo("4.3");
        assertThat(row(sheet, "K").unit()).isEqualTo("mmol/L");
    }

    @Test
    void resultsOfARequestThatIsNotInWorkCannotBeEntered() {
        assertThatThrownBy(() -> service.save("RL-2026-00061", List.of(entry("GLU", "90")))).isInstanceOf(ConflictException.class);
    }

    @Test
    void validationReportsTheRequest() {
        service.save("RL-2026-00060", List.of(entry("K", "4.2"), entry("NA", "140"), entry("CREA", "0.95"), entry("HB", "14.1")));
        ResultSheet report = service.validate("RL-2026-00060", new ValidateRequest("Dr. Carlo Riva"));
        assertThat(report.status()).isEqualTo(OrderStatus.REFERTATA);
        assertThat(report.validatedBy()).isEqualTo("Dr. Carlo Riva");
        assertThat(service.report("RL-2026-00060").rows()).hasSize(4);
    }
}
