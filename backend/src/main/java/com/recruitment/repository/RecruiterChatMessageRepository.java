package com.recruitment.repository;

import com.recruitment.entity.RecruiterChatMessage;
import com.recruitment.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RecruiterChatMessageRepository extends JpaRepository<RecruiterChatMessage, Long> {
    List<RecruiterChatMessage> findTop30ByUserOrderByCreatedAtDesc(User user);
    void deleteByUser(User user);
}
