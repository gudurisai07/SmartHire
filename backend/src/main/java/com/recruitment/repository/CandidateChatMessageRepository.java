package com.recruitment.repository;

import com.recruitment.entity.CandidateChatMessage;
import com.recruitment.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CandidateChatMessageRepository extends JpaRepository<CandidateChatMessage, Long> {
    List<CandidateChatMessage> findTop30ByUserOrderByCreatedAtDesc(User user);
    void deleteByUser(User user);
}
