package com.recruitment.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.recruitment.ai.AiService;
import com.recruitment.ai.InterviewTranscriptionService;
import com.recruitment.dto.InterviewAnswerResponse;
import com.recruitment.entity.Candidate;
import com.recruitment.entity.InterviewResponse;
import com.recruitment.entity.MockInterview;
import com.recruitment.entity.User;
import com.recruitment.repository.CandidateRepository;
import com.recruitment.repository.InterviewResponseRepository;
import com.recruitment.repository.JobRepository;
import com.recruitment.repository.MockInterviewRepository;
import com.recruitment.repository.UserRepository;
import com.recruitment.service.FileStorageService;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.multipart.MultipartFile;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MockInterviewControllerTest {
    private final MockInterviewRepository interviews = mock(MockInterviewRepository.class);
    private final InterviewResponseRepository responses = mock(InterviewResponseRepository.class);
    private final CandidateRepository candidates = mock(CandidateRepository.class);
    private final UserRepository users = mock(UserRepository.class);
    private final AiService ai = mock(AiService.class);
    private final InterviewTranscriptionService transcription = mock(InterviewTranscriptionService.class);
    private final FileStorageService fileStorage = mock(FileStorageService.class);
    private final MockInterviewController controller = new MockInterviewController(
            interviews, responses, candidates, users, mock(JobRepository.class),
            ai, transcription, fileStorage);

    @Test
    void videoResponseTranscribesRecordingAndStoresEvaluatedAnswer() throws Exception {
        long interviewId = 41L;
        String email = "candidate@example.com";
        User user = mock(User.class);
        Candidate candidate = mock(Candidate.class);
        MockInterview interview = mock(MockInterview.class);
        when(interviews.findById(interviewId)).thenReturn(Optional.of(interview));
        when(interview.getCandidate()).thenReturn(candidate);
        when(candidate.getUser()).thenReturn(user);
        when(user.getEmail()).thenReturn(email);
        when(users.findByEmail(email)).thenReturn(Optional.of(user));
        when(candidates.findByUser(user)).thenReturn(Optional.of(candidate));
        when(candidate.getSkills()).thenReturn("Java");
        when(transcription.transcribe(any(byte[].class), eq("video/webm"))).thenReturn("I built a Java service.");
        when(ai.evaluateInterviewAnswer("Describe your project.", "I built a Java service.",
                "Java", "Interview role")).thenReturn(new ObjectMapper().readTree("{\"score\":84,\"strengths\":[]}"));
        when(fileStorage.store(any(MultipartFile.class), eq("interviews/" + interviewId + "/video"), eq("video")))
                .thenReturn("video-path");
        when(responses.save(any(InterviewResponse.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        var authentication = new UsernamePasswordAuthenticationToken(email, "password");
        var video = new MockMultipartFile("file", "answer.webm", "video/webm", new byte[]{1, 2, 3});

        InterviewAnswerResponse result = controller.videoResponse(
                interviewId, "Describe your project.", video, authentication);

        assertEquals(84, result.aiScore());
        assertEquals("I built a Java service.", result.transcribedAnswer());
        verify(ai).evaluateInterviewAnswer("Describe your project.", "I built a Java service.",
                "Java", "Interview role");
        verify(fileStorage).store(video, "interviews/" + interviewId + "/video", "video");
    }
}
