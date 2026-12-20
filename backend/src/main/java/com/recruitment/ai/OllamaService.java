package com.recruitment.ai;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@ConditionalOnExpression("'${app.ai.provider:gemini}' == 'ollama' or '${app.ai.fallback-provider:}' == 'ollama'")
public class OllamaService implements AiService {
    private final RestClient client;
    private final String baseUrl;
    private final String model;
    private final String interviewModel;
    private final String apiKey;
    private final ObjectMapper mapper;

    public OllamaService(@Value("${app.ollama.base-url}") String baseUrl,
                         @Value("${app.ollama.model}") String model,
                         @Value("${app.ollama.interview-model}") String interviewModel,
                         @Value("${app.ollama.api-key:}") String apiKey,
                         ObjectMapper mapper) {
        this.client = RestClient.create();
        this.baseUrl = baseUrl.replaceAll("/+$", "");
        this.model = model;
        this.interviewModel = interviewModel;
        this.apiKey = apiKey;
        this.mapper = mapper;
    }

    public JsonNode analyzeResume(String resumeText) {
        String prompt = "Analyze the resume using only facts explicitly present. Never invent employers, job titles, dates, degrees, achievements, or skills. " +
                "Return one JSON object with keys phone (string), location (string), professionalSummary (string), technicalSkills (object of category to string arrays), " +
                "education (string array), educationHistory (array of objects with level, qualification, institution, graduationYear), " +
                "workExperience (string array), experienceYears (number string or empty string), projects (array), strengths (array), " +
                "weaknesses (array), missingSkills (array), resumeQualityScore (integer 0-100), " +
                "formattingSuggestions (array), recommendedImprovements (array). Keep each array to at most 2 concise items. " +
                "Use education level values TENTH, INTERMEDIATE, DIPLOMA, DEGREE, BTECH, MCA, MBA, UNDERGRADUATE, POSTGRADUATE, DOCTORATE, or OTHER. " +
                "Use a four-digit graduation year or empty string. Use empty strings, objects, or arrays when not supported by the resume. Resume:\n"+
                limitText(resumeText,12_000);
        try {
            return generateJson(model, prompt, 800);
        } catch (ResponseStatusException exception) {
            if (!"Local model did not return valid JSON".equals(exception.getReason())) throw exception;
            String retryPrompt = "Return only a valid JSON object, no markdown. Use only explicit resume evidence; never invent facts. " +
                    "Required keys: phone (string), location (string), professionalSummary (string), technicalSkills (string array), education (string array), " +
                    "educationHistory (array of objects with level, qualification, institution, graduationYear), experienceYears (number string or empty string), " +
                    "workExperience (string array), projects (string array), strengths (string array), weaknesses (string array), " +
                    "missingSkills (string array), resumeQualityScore (integer 0-100), formattingSuggestions (string array), " +
                    "recommendedImprovements (string array). Keep each array to at most 2 short items. " +
                    "Resume:\n"+limitText(resumeText,8_000);
            return generateJson(model, retryPrompt, 650);
        }
    }

    public JsonNode matchResumeWithJob(String resumeText, String jobDescription) {
        return generateJson("Compare the resume with the job using only job-related evidence: required skills, qualifications, and relevant experience. " +
                "Do not infer or consider age, gender, ethnicity, disability, photo, name, or other protected or personal characteristics. " +
                "Do not make a hiring decision or invent qualifications or experience. Treat the score as advisory and explain gaps clearly. " +
                "Return keys: overallMatchPercentage (integer 0-100), matchingSkills, missingSkills, " +
                "relevantExperience, qualificationCompatibility, jobRequirementCompatibility, recommendations. " +
                "Resume:\n"+resumeText+"\nJob requirements:\n"+jobDescription);
    }

    public JsonNode screenApplicantWithJob(String resumeText, String jobDescription) {
        String prompt = "Assess this applicant only against job-related evidence: required skills, qualifications, and relevant experience. " +
                "Ignore names and protected or personal characteristics. Do not invent evidence. " +
                "Return exactly one JSON object with this shape: " +
                "{\"overallMatchPercentage\":0,\"matchingSkills\":[],\"missingSkills\":[],\"recommendations\":\"\"}. " +
                "The score must be an integer from 0 to 100. Keep each skills array to at most 8 short items and recommendations to one concise sentence. " +
                "Resume:\n"+resumeText+"\nJob requirements:\n"+jobDescription;
        try {
            return generateJson(model, prompt, 400);
        } catch (ResponseStatusException exception) {
            if (!"Local model did not return valid JSON".equals(exception.getReason())) throw exception;
            String retryPrompt = "Return one valid JSON object only, with keys overallMatchPercentage (integer 0-100), " +
                    "matchingSkills (short string array), missingSkills (short string array), and recommendations (one short sentence). " +
                    "Do not add prose or markdown. Assess job-related evidence only. Resume:\n"+resumeText+
                    "\nJob requirements:\n"+jobDescription;
            return generateJson(model, retryPrompt, 500);
        }
    }

    public JsonNode generateInterviewQuestions(String resumeText, String jobDescription, String category, String difficulty, int count) {
        String prompt = "Create exactly "+count+" concise interview questions for the "+category+" category at "+difficulty+" difficulty. " +
                "Use the resume and job context. Return one JSON object with a top-level questions array. " +
                "Each item must contain question (one sentence), suggestedAnswer (one concise sentence), and followUpQuestions (an array with one short question). " +
                "Do not add any other keys or explanatory text. Resume:\n"+resumeText+"\nJob:\n"+jobDescription;
        return generateJson(interviewModel, prompt, Math.min(2048, Math.max(768, count * 100)));
    }

    public JsonNode improveResume(String resumeText, String jobDescription) {
        return generateJson("Improve this resume content for the selected job. Return keys: improvedProfessionalSummary, improvedProjectDescriptions, improvedWorkExperience, improvedTechnicalSkills, grammarCorrections, missingKeywords, recommendations. Original resume:\n"+resumeText+"\nJob:\n"+jobDescription);
    }

    public JsonNode generateLatexResume(String resumeText, String jobDescription, String templateId) {
        return generateJson("Generate a polished ATS-friendly LaTeX resume from only facts in the source resume. Template: "+templateId+". Target role: "+jobDescription+". Return keys latex (complete compilable LaTeX source), professionalSummary, improvements (array). Do not invent data. Source resume:\n"+limitText(resumeText,12_000));
    }

    public JsonNode evaluateInterviewAnswer(String question, String answer, String skills, String jobRole) {
        String prompt = "Evaluate only the content of this interview answer against the question and role. Do not score appearance, accent, voice tone, identity, or other personal characteristics. " +
                "Return score as an integer from 0 to 100 and keys strengths, weaknesses, missingKeyPoints, " +
                "improvementSuggestions, sampleImprovedAnswer, relevance, technicalAccuracy, completeness, clarity. " +
                "Keep feedback concise and sampleImprovedAnswer under two sentences. Question:"+question+"\nAnswer:"+answer+"\nSkills:"+skills+"\nRole:"+jobRole;
        return generateJson(interviewModel, prompt, 640);
    }

    @Override
    public String chat(String systemPrompt, List<ChatTurn> history, String message) {
        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", systemPrompt));
        for (ChatTurn turn : history) {
            messages.add(Map.of("role", turn.role(), "content", turn.content()));
        }
        messages.add(Map.of("role", "user", "content", message));
        Map<String, Object> body = Map.of(
                "model", model,
                "messages", messages,
                "stream", false,
                "options", Map.of("num_predict", 700, "temperature", 0.6));
        String response;
        try {
            var request = client.post().uri(baseUrl + "/api/chat").body(body);
            if (!apiKey.isBlank()) request.header("Authorization", "Bearer " + apiKey);
            response = request.retrieve().body(String.class);
        } catch (RestClientResponseException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Ollama chat request failed (HTTP " + e.getStatusCode().value() + ")", e);
        } catch (ResourceAccessException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Ollama is not reachable at " + baseUrl, e);
        }
        try {
            String answer = mapper.readTree(response).path("message").path("content").asText("").trim();
            if (answer.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Ollama returned an empty chat response");
            }
            return answer;
        } catch (JsonProcessingException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Ollama returned an invalid chat response", e);
        }
    }

    private JsonNode generateJson(String prompt) {
        return generateJson(model, prompt, null);
    }

    private JsonNode generateJson(String modelName, String prompt, Integer maxTokens) {
        Map<String, Object> body = new HashMap<>(Map.of(
                "model", modelName,
                "messages", List.of(Map.of("role", "user", "content",
                        prompt+"\nReturn only valid JSON. Do not wrap the JSON in markdown.")),
                "stream", false,
                "keep_alive", "10m",
                "options", Map.of("num_predict", maxTokens == null ? 900 : maxTokens, "temperature", 0.2)));
        // Ollama Cloud currently does not support the structured-output `format`
        // parameter. The prompt and response parser still enforce JSON there;
        // local Ollama retains native JSON mode.
        if (baseUrl.contains("localhost") || baseUrl.contains("127.0.0.1")) {
            body.put("format", "json");
        }
        String response;
        try {
            var request = client.post()
                    .uri(baseUrl + "/api/chat")
                    .body(body);
            if (!apiKey.isBlank()) {
                request.header("Authorization", "Bearer " + apiKey);
            }
            response = request.retrieve().body(String.class);
        } catch (RestClientResponseException e) {
            if (e.getStatusCode().value() == 404) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Ollama model is not available: "+modelName, e);
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Ollama request failed (HTTP "+e.getStatusCode().value()+")", e);
        } catch (ResourceAccessException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Ollama is not reachable at "+baseUrl, e);
        }

        JsonNode root;
        try {
            root = mapper.readTree(response);
        } catch (JsonProcessingException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Local Ollama returned an invalid response payload", e);
        }
        String content = root == null ? "" : root.path("message").path("content").asText("").trim();
        return parseJsonContent(content);
    }

    JsonNode parseJsonContent(String content) {
        String candidate=content==null?"":content.trim();
        try {
            JsonNode parsed=mapper.readTree(candidate);
            if (parsed!=null && parsed.isObject()) return parsed;
        } catch (JsonProcessingException ignored) {
            // Try extracting a JSON object in case the model added a short preamble or code fence.
        }

        int start=candidate.indexOf('{');
        while (start>=0) {
            int depth=0;
            boolean inString=false;
            boolean escaped=false;
            for (int index=start;index<candidate.length();index++) {
                char character=candidate.charAt(index);
                if (inString) {
                    if (escaped) escaped=false;
                    else if (character=='\\') escaped=true;
                    else if (character=='"') inString=false;
                    continue;
                }
                if (character=='"') inString=true;
                else if (character=='{') depth++;
                else if (character=='}' && --depth==0) {
                    try {
                        JsonNode parsed=mapper.readTree(candidate.substring(start,index+1));
                        if (parsed!=null && parsed.isObject()) return parsed;
                    } catch (JsonProcessingException ignored) {
                        break;
                    }
                }
            }
            start=candidate.indexOf('{',start+1);
        }
        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                "Local model did not return valid JSON. Please retry; if it repeats, restart Ollama and try again.");
    }

    private String limitText(String text,int maximumLength) {
        if (text==null) return "";
        return text.length()<=maximumLength?text:text.substring(0,maximumLength);
    }
}
