package com.hometogether.task.repository;

import com.hometogether.task.entity.FamilyTask;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface FamilyTaskRepository extends JpaRepository<FamilyTask, Long> {

    Optional<FamilyTask> findByIdAndFamilyIdAndDeletedAtIsNull(Long id, Long familyId);
    Optional<FamilyTask> findByIdAndFamilyIdAndDeletedAtIsNotNull(Long id, Long familyId);
    List<FamilyTask> findAllByFamilyIdAndDeletedAtIsNotNullOrderByDeletedAtDesc(Long familyId);
    List<FamilyTask> findAllByDeletedAtIsNullAndStatusIn(List<String> statuses);
    void deleteAllByDeletedAtBefore(Instant cutoff);

    @Query("""
        select t from FamilyTask t
        where t.familyId = :familyId
          and t.deletedAt is null
          and (
            :status is null
            or (:status = 'OVERDUE' and t.status in ('TODO', 'IN_PROGRESS') and t.dueAt is not null and t.dueAt < :now)
            or (:status <> 'OVERDUE' and t.status = :status)
          )
          and (:priority is null or t.priority = :priority)
          and (
            :assigneeId is null
            or t.assignedTo = :assigneeId
            or concat(',', replace(replace(replace(coalesce(t.assigneeIdsJson, ''), '[', ''), ']', ''), ' ', ''), ',')
               like concat('%,', cast(:assigneeId as string), ',%')
          )
          and (:dueBefore is null or (t.dueAt is not null and t.dueAt <= :dueBefore))
          and (:q is null or lower(t.title) like lower(concat('%', :q, '%')))
        order by
          case when t.status = 'COMPLETED' then 1 else 0 end asc,
          case when :sortBy = 'PRIORITY_DESC' then
            case t.priority when 'URGENT' then 0 when 'HIGH' then 1 when 'MEDIUM' then 2 else 3 end
          else 0 end asc,
          case when :sortBy = 'CREATED_DESC' then 0 else 1 end asc,
          case when :sortBy = 'DUE_ASC' then case when t.dueAt is null then 1 else 0 end else 0 end asc,
          case when :sortBy = 'DUE_ASC' then t.dueAt else null end asc,
          t.createdAt desc,
          t.id desc
        """)
    Page<FamilyTask> findFiltered(
        @Param("familyId") Long familyId,
        @Param("status") String status,
        @Param("priority") String priority,
        @Param("assigneeId") Long assigneeId,
        @Param("dueBefore") Instant dueBefore,
        @Param("q") String q,
        @Param("now") Instant now,
        @Param("sortBy") String sortBy,
        Pageable pageable
    );
}
