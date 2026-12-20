package com.recruitment.controller;

import com.recruitment.dto.CandidateProjectDtos.ProjectRequest;
import com.recruitment.dto.CandidateProjectDtos.ProjectResponse;
import com.recruitment.entity.Candidate;
import com.recruitment.entity.CandidateProject;
import com.recruitment.entity.User;
import com.recruitment.repository.CandidateProjectRepository;
import com.recruitment.repository.CandidateRepository;
import com.recruitment.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/candidates/projects")
@PreAuthorize("hasRole('CANDIDATE')")
public class CandidateProjectController {
    private final CandidateProjectRepository projects;
    private final CandidateRepository candidates;
    private final UserRepository users;

    public CandidateProjectController(
            CandidateProjectRepository projects,
            CandidateRepository candidates,
            UserRepository users) {
        this.projects = projects;
        this.candidates = candidates;
        this.users = users;
    }

    @GetMapping
    public List<ProjectResponse> list(Authentication authentication) {
        Candidate candidate = currentCandidate(authentication);
        return projects.findByCandidateOrderByCreatedAtDesc(candidate).stream()
                .map(ProjectResponse::from)
                .toList();
    }

    @PostMapping
    public ProjectResponse create(@Valid @RequestBody ProjectRequest request, Authentication authentication) {
        validateProject(request);
        CandidateProject project = new CandidateProject();
        project.setCandidate(currentCandidate(authentication));
        copy(project, request);
        return ProjectResponse.from(projects.save(project));
    }

    @PutMapping("/{id}")
    public ProjectResponse update(
            @PathVariable Long id,
            @Valid @RequestBody ProjectRequest request,
            Authentication authentication) {
        validateProject(request);
        CandidateProject project = ownedProject(id, authentication);
        copy(project, request);
        return ProjectResponse.from(projects.save(project));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Authentication authentication) {
        projects.delete(ownedProject(id, authentication));
    }

    private void copy(CandidateProject project, ProjectRequest request) {
        project.setTitle(request.title().trim());
        project.setTaggedAs(request.taggedAs());
        project.setClientName(request.clientName().trim());
        project.setStatus(request.status());
        project.setStartDate(blankToNull(request.startDate()));
        project.setEndDate(blankToNull(request.endDate()));
        project.setDescription(request.description().trim());
        project.setLiveDemoUrl(validateUrl(request.liveDemoUrl(), "Live demo"));
        project.setGithubUrl(validateUrl(request.githubUrl(), "GitHub"));
    }

    private void validateProject(ProjectRequest request) {
        String start = blankToNull(request.startDate());
        String end = blankToNull(request.endDate());
        if (start != null && end != null && YearMonth.parse(end).isBefore(YearMonth.parse(start))) {
            throw badRequest("The project end date must be on or after the start date.");
        }
        validateUrl(request.liveDemoUrl(), "Live demo");
        validateUrl(request.githubUrl(), "GitHub");
    }

    private String validateUrl(String value, String label) {
        String url = blankToNull(value);
        if (url == null) return null;
        try {
            URI uri = URI.create(url);
            String scheme = uri.getScheme();
            if (scheme == null || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))
                    || uri.getHost() == null || uri.getUserInfo() != null) {
                throw badRequest(label + " link must be a valid http or https URL.");
            }
        } catch (IllegalArgumentException exception) {
            throw badRequest(label + " link must be a valid http or https URL.");
        }
        return url;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private Candidate currentCandidate(Authentication authentication) {
        User user = users.findByEmail(authentication.getName()).orElseThrow();
        return candidates.findByUser(user).orElseGet(() -> {
            Candidate candidate = new Candidate();
            candidate.setUser(user);
            return candidates.save(candidate);
        });
    }

    private CandidateProject ownedProject(Long id, Authentication authentication) {
        Candidate candidate = currentCandidate(authentication);
        CandidateProject project = projects.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found."));
        if (!project.getCandidate().getId().equals(candidate.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot manage another candidate's project.");
        }
        return project;
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
