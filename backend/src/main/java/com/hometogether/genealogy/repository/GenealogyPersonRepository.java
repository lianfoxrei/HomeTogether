package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyPerson;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GenealogyPersonRepository extends JpaRepository<GenealogyPerson, Long> {
    List<GenealogyPerson> findAllByGenealogyIdAndDeletedAtIsNullAndMergedIntoPersonIdIsNullOrderByBirthDateAscFullNameAsc(Long genealogyId);
    Optional<GenealogyPerson> findByIdAndGenealogyIdAndDeletedAtIsNull(Long id, Long genealogyId);
    Optional<GenealogyPerson> findByIdAndGenealogyId(Long id, Long genealogyId);
}
