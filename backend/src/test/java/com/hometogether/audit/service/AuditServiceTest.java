package com.hometogether.audit.service;

import com.hometogether.audit.entity.AuditLog;
import com.hometogether.audit.repository.AuditLogRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class AuditServiceTest {

    @Mock
    private AuditLogRepository auditLogRepository;

    @Test
    void log_wrapsPlainStringAsValidJsonString() {
        AuditService service = new AuditService(auditLogRepository);
        service.log(1L, "GENEALOGY", 10L, "GENEALOGY_PERSON_UPDATED", "GENEALOGY_PERSON", 40L,
            "Nguyễn Văn \"An\"", "Trần Thị Bình", "SUCCESS", null);

        ArgumentCaptor<AuditLog> captor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(captor.capture());
        AuditLog saved = captor.getValue();
        assertThat(saved.getBeforeData()).isEqualTo("\"Nguyễn Văn \\\"An\\\"\"");
        assertThat(saved.getAfterData()).isEqualTo("\"Trần Thị Bình\"");
    }

    @Test
    void log_preservesExistingJsonObjectsArraysAndNumbers() {
        AuditService service = new AuditService(auditLogRepository);
        service.log(1L, "FAMILY", 5L, "UPDATE", "ENTITY", 1L,
            "{\"old\":1}", "[1,2,3]", "SUCCESS", null);

        ArgumentCaptor<AuditLog> captor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(captor.capture());
        assertThat(captor.getValue().getBeforeData()).isEqualTo("{\"old\":1}");
        assertThat(captor.getValue().getAfterData()).isEqualTo("[1,2,3]");
    }
}
