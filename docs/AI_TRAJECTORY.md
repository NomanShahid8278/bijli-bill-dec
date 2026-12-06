# AI usage trajectory (guide section 8.4)

This project was built with **Claude Code**, Anthropic's coding agent, in the Claude desktop app.
The agent session (every prompt and reply, plus a one-line summary of each tool call) is exported from the desktop app
and included as [`ai-trajectory/claude-code-session.md`](ai-trajectory/claude-code-session.md). Raw tool output and
screenshots are left out to keep the file within the submission's size limit, and the author's personal email address
was replaced with their work address.

The three kinds of AI interaction the guide asks for:

| What | Where |
|---|---|
| LLM interaction history (trajectory) | `docs/ai-trajectory/claude-code-session.md`, the exported Claude Code session |
| AI API prompts (used by the solution at runtime) | [`docs/PROMPTS.md`](PROMPTS.md), generated from `apps/api/src/extraction/extraction.prompts.ts`, `apps/api/src/answers/answers.prompts.ts` and `apps/api/src/answers/explanations.prompts.ts` |
| Coding-agent prompts (what I asked the coding agent) | Listed below, in order |

## Coding-agent prompts (in order)

1. "I have provided the participant guide, project documentation, CSV templates, training bills and supporting data in this workspace. First, carefully analyze all the documents and understand the complete problem statement, expected outputs, constraints and evaluation criteria. Based on your analysis, propose a production-quality architecture and technology stack. I prefer MERN/NestJS with React, Vite, MongoDB, TypeScript and Shadcn UI. The application should have a fascinating, modern, fully responsive interface. Prioritize correctness, scalability, modularity and maintainability over unnecessary complexity. Before implementation, explain the architecture and how every requirement will be addressed."

2. Setup questions and confirmations (getting an Anthropic API key, configuring the API budget, selecting the model, and confirming that the API key was added).

3. "Now implement the complete application according to the approved architecture. Ensure that the frontend, backend, database, document processing, AI integration and output generation work together end to end. Every feature and requirement in the participant guide must be functional. Do not leave placeholders or incomplete workflows. Keep the extraction, validation, answer generation and explanation logic modular and ensure numerical calculations are independently verified."

4. "Build a professional and intuitive UI for the complete workflow, including bill uploading, processing, extracted information, question answering and generated outputs. Ensure consistent components, responsive layouts, meaningful loading states, proper error handling and a polished user experience across every screen."

5. "The Ask functionality is not working. Investigate the complete flow from the frontend to the backend and AI service. Identify the actual root cause, fix it properly and test the functionality end to end rather than applying a temporary workaround."

6. "Is every part of the application completed according to the participant guide? I want a comprehensive requirement-by-requirement audit. Check every feature, calculation, extraction field, CSV column, validation rule and expected workflow. Identify anything missing, incomplete or potentially incorrect, and fix the issues. Also explain how the AI model works, what algorithm or approach is used for extraction, and whether we are training a model or using an existing LLM."

7. "Run the solution against all five provided training bills. Compare every extracted field and generated value against the original bill images and the guide's KESC_0008 reference example. Identify discrepancies, especially false-positive warnings, forecast fallbacks, FPA calculations, duplicate charges and numerical inconsistencies. Fix the underlying logic and rerun the tests to verify the results."

8. "Implement an automated validation command (npm run validate) that checks the generated CSV files against the participant guide. Validate the exact column names, column ordering, required fields, data types, formatting and numerical consistency. I want the solution to be independently verifiable and reproducible without depending on the frontend."

9. "Review the complete codebase as a senior software architect. The architecture should be top-notch without any structural mistakes. Improve the separation of concerns, module boundaries, dependency management, naming conventions for files, variables, functions and components, error handling and TypeScript type safety. Refactor the application into proper NestJS feature modules, feature-based React folders and shared contracts. Avoid unnecessary abstractions and ensure the final architecture is clean and maintainable."

10. "After the architectural refactoring, perform a comprehensive regression check against the previous working implementation. Compare the outputs for all stored readings and investigate every difference. Ensure that existing functionality and extraction accuracy are preserved. Do not consider the refactoring complete until all regressions are understood and resolved."

11. "I have attached screenshots of the submission portal's rules. Carefully review the permitted AI model list and verify that our selected model complies with the competition requirements. If the current model is not permitted, switch to an explicitly allowed model while preserving the existing functionality. Do not make assumptions about model eligibility."

12. "Which LLM are we currently using? Explain which algorithm or extraction approach is implemented, which files contain the prompts and how the model processes the electricity bills. Also clarify whether the participant guide requires us to train our own model or whether using an existing pretrained model through an API is acceptable. Make sure our documentation accurately reflects the actual implementation."

13. "After switching to the permitted Claude Haiku 4.5 model, evaluate its extraction accuracy against all provided training bills. The initial agreement is not sufficient. Analyze the incorrect fields and identify why the model is producing inconsistent results. Propose and implement improvements that increase reliability without manually modifying any extracted or generated output values."

14. "Improve the extraction pipeline using self-consistency voting with three independent reads, targeted image crops and zooming, summary-row validation and wider arithmetic consistency checks. Ensure that conflicting extraction results are resolved systematically. Measure the accuracy before and after these improvements using the same datasets. Also test against the test bills and report the actual results."

15. "Review the complete application architecture again after the accuracy improvements. Ensure that AI prompts, extraction services, answer generation, explanations and validation logic are properly separated. Check for duplicated logic, unnecessary dependencies and inconsistent naming. Keep the implementation maintainable without compromising the measured accuracy."

16. "Create the complete technical documentation explaining the architecture, AI processing pipeline, model selection, extraction methodology, algorithms, validation strategy and runtime prompts. Clearly explain that we are using an existing pretrained LLM rather than claiming to have trained a custom model. Ensure the documentation matches the actual source code."

17. "Perform one final submission-readiness audit. Verify that all requirements are satisfied, the documentation is accurate, the CSV files are generated correctly, the AI trajectory is included, the runtime prompts are documented and the demonstration video is present. Check for missing files, unnecessary dependencies, temporary files and development artifacts."

18. "Prepare the final ZIP archive. Only include files necessary for evaluation and preserve the required directory structure. Do not include unnecessary dependencies, caches, build artifacts, temporary outputs or unrelated development files. Verify the final archive contents before considering the submission ready."

## How the agent worked (summary of the trajectory)

1. Read the participant guide, CSV templates, training bills and supporting documents, identified the complete requirements and designed the initial application architecture.

2. Built the NestJS + MongoDB API and Vite + React UI, integrated the Anthropic API, implemented document extraction, answer generation and explanations, and tested the application in a browser.

3. Investigated and fixed the Ask functionality, then performed a full requirement-by-requirement audit against the participant guide.

4. Ran the solution on all 5 training bills and compared every field with the original bill images and the guide's KESC_0008 example. Identified and fixed false-positive warnings, the forecast fallback, and a double-counted FPA line.

5. Implemented npm run validate to check generated outputs against the guide's CSV requirements.

6. Refactored the codebase into NestJS feature modules, feature-based React folders and a shared contracts package. A regression check confirmed that the refactored code produced byte-identical results on 26 of 27 stored readings; the remaining case was a crash that the refactor fixed.

7. After reviewing the submission portal's permitted-model list, switched from Claude Opus 5.5 to Claude Haiku 4.5 to ensure model compliance.

8. Evaluated the approved model's initial extraction performance, which achieved 84% agreement on the training bills. Investigated the errors and implemented self-consistency voting (3 reads), zoomed image crops, a summary-row guard and wider arithmetic checks.

9. These improvements raised agreement to 96.7% on the training bills and 98.9% on the test bills.

10. Reviewed the complete architecture, AI methodology and runtime prompts, and documented the distinction between using an existing pretrained LLM and training a custom model.

11. Prepared the demonstration workflow. The author recorded the actual application independently, and the agent checked the recording's length and content before compressing it into demo/demo.mp4.

12. Performed the final submission audit and prepared a clean ZIP archive containing the required source code, documentation, generated outputs and demonstration video.

No output values were edited by hand. Both CSV files are produced only by `npm run solve` or the in-app button.
