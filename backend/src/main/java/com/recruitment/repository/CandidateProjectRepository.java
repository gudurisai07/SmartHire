package com.recruitment.repository;

import com.recruitment.entity.Candidate;
import com.recruitment.entity.CandidateProject;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CandidateProjectRepository extends JpaRepository<CandidateProject, Long> {
    List<CandidateProject> findByCandidateOrderByCreatedAtDesc(Candidate candidate);
}
