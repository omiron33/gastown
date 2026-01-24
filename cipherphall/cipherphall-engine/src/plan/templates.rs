//! Prompt Templates
//!
//! Templates for different types of tasks (implementation, review, test, etc.)

/// Type of task for template selection
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TaskType {
    /// Code implementation task
    Implementation,
    /// Code review task
    Review,
    /// Testing task
    Test,
    /// Research/exploration task
    Research,
    /// Bug fix task
    BugFix,
    /// Refactoring task
    Refactor,
    /// Documentation task
    Documentation,
    /// Generic/unknown task
    Generic,
}

impl TaskType {
    /// Infer task type from task text
    pub fn infer_from_text(text: &str) -> Self {
        let lower = text.to_lowercase();

        if lower.contains("review") || lower.contains("check") {
            TaskType::Review
        } else if lower.contains("test") || lower.contains("spec") {
            TaskType::Test
        } else if lower.contains("research") || lower.contains("investigate") || lower.contains("explore") {
            TaskType::Research
        } else if lower.contains("fix") || lower.contains("bug") || lower.contains("issue") {
            TaskType::BugFix
        } else if lower.contains("refactor") || lower.contains("cleanup") || lower.contains("improve") {
            TaskType::Refactor
        } else if lower.contains("document") || lower.contains("readme") || lower.contains("docs") {
            TaskType::Documentation
        } else if lower.contains("implement") || lower.contains("create") || lower.contains("add") || lower.contains("build") {
            TaskType::Implementation
        } else {
            TaskType::Generic
        }
    }
}

/// Prompt template configuration
#[derive(Debug, Clone)]
pub struct PromptTemplate {
    pub implementation: String,
    pub review: String,
    pub test: String,
    pub research: String,
    pub bug_fix: String,
    pub refactor: String,
    pub documentation: String,
    pub generic: String,
}

impl Default for PromptTemplate {
    fn default() -> Self {
        Self {
            implementation: DEFAULT_IMPLEMENTATION_TEMPLATE.to_string(),
            review: DEFAULT_REVIEW_TEMPLATE.to_string(),
            test: DEFAULT_TEST_TEMPLATE.to_string(),
            research: DEFAULT_RESEARCH_TEMPLATE.to_string(),
            bug_fix: DEFAULT_BUGFIX_TEMPLATE.to_string(),
            refactor: DEFAULT_REFACTOR_TEMPLATE.to_string(),
            documentation: DEFAULT_DOCUMENTATION_TEMPLATE.to_string(),
            generic: DEFAULT_GENERIC_TEMPLATE.to_string(),
        }
    }
}

impl PromptTemplate {
    /// Get the template for a given task type
    pub fn get_template(&self, task_type: TaskType) -> &str {
        match task_type {
            TaskType::Implementation => &self.implementation,
            TaskType::Review => &self.review,
            TaskType::Test => &self.test,
            TaskType::Research => &self.research,
            TaskType::BugFix => &self.bug_fix,
            TaskType::Refactor => &self.refactor,
            TaskType::Documentation => &self.documentation,
            TaskType::Generic => &self.generic,
        }
    }

    /// Create a minimal template set
    pub fn minimal() -> Self {
        Self {
            implementation: "Implement the described functionality. Write clean, working code.".to_string(),
            review: "Review the code for issues. Report findings.".to_string(),
            test: "Write tests for the described functionality.".to_string(),
            research: "Research the topic and provide findings.".to_string(),
            bug_fix: "Fix the described bug. Verify the fix works.".to_string(),
            refactor: "Refactor the code as described. Maintain behavior.".to_string(),
            documentation: "Write clear documentation as described.".to_string(),
            generic: "Complete the task as described.".to_string(),
        }
    }
}

const DEFAULT_IMPLEMENTATION_TEMPLATE: &str = r#"### Implementation Guidelines

1. **Read existing code first** - Understand the codebase before making changes
2. **Follow existing patterns** - Match the project's coding style and conventions
3. **Write clean code** - Clear variable names, small functions, good structure
4. **Handle errors properly** - Use appropriate error handling for the language
5. **Test your changes** - Run existing tests and add new ones if appropriate
6. **Avoid over-engineering** - Keep solutions simple and focused on the task
7. **Document complex logic** - Add comments only where the code isn't self-explanatory

### Deliverables
- Working code that implements the described functionality
- Code should compile/run without errors
- Tests should pass"#;

const DEFAULT_REVIEW_TEMPLATE: &str = r#"### Review Guidelines

1. **Check for bugs** - Logic errors, edge cases, null handling
2. **Security review** - Input validation, injection risks, auth issues
3. **Performance** - Unnecessary loops, N+1 queries, memory leaks
4. **Code quality** - Readability, maintainability, naming
5. **Tests** - Adequate coverage, edge cases tested

### Deliverables
- List of issues found (if any) with severity and location
- Suggestions for improvements
- Overall assessment"#;

const DEFAULT_TEST_TEMPLATE: &str = r#"### Testing Guidelines

1. **Cover happy paths** - Normal expected behavior
2. **Cover edge cases** - Empty inputs, boundaries, limits
3. **Cover error cases** - Invalid inputs, failures, exceptions
4. **Use clear test names** - Describe what the test verifies
5. **Keep tests focused** - One assertion per test when possible
6. **Use appropriate mocking** - Isolate the unit under test

### Deliverables
- Test files with comprehensive coverage
- All tests should pass
- Document any test utilities or fixtures created"#;

const DEFAULT_RESEARCH_TEMPLATE: &str = r#"### Research Guidelines

1. **Gather information** - Search codebase, docs, web resources
2. **Analyze findings** - Identify patterns, options, tradeoffs
3. **Provide context** - Explain how findings relate to the project
4. **Make recommendations** - Suggest next steps or approaches
5. **Document sources** - Reference where information came from

### Deliverables
- Summary of findings
- Analysis of options/approaches
- Recommendations for moving forward"#;

const DEFAULT_BUGFIX_TEMPLATE: &str = r#"### Bug Fix Guidelines

1. **Reproduce the bug** - Understand exactly what's happening
2. **Find root cause** - Don't just fix symptoms
3. **Create minimal fix** - Avoid unrelated changes
4. **Add regression test** - Prevent the bug from returning
5. **Verify fix works** - Test the specific scenario
6. **Check for similar issues** - Look for the same bug elsewhere

### Deliverables
- Fixed code that resolves the bug
- Test that would have caught the bug
- Brief explanation of root cause and fix"#;

const DEFAULT_REFACTOR_TEMPLATE: &str = r#"### Refactoring Guidelines

1. **Maintain behavior** - External behavior must stay the same
2. **Small steps** - Make incremental changes, not big rewrites
3. **Run tests frequently** - Verify nothing breaks
4. **Improve one thing** - Don't try to fix everything at once
5. **Clear naming** - Use descriptive names for new abstractions
6. **Document why** - Explain the motivation for changes

### Deliverables
- Refactored code with improved structure
- All tests still passing
- Brief explanation of changes made"#;

const DEFAULT_DOCUMENTATION_TEMPLATE: &str = r#"### Documentation Guidelines

1. **Be accurate** - Verify what you're documenting
2. **Be concise** - Avoid unnecessary verbosity
3. **Include examples** - Show how to use things
4. **Target audience** - Write for the intended reader
5. **Keep updated** - Reflect current state, not outdated info
6. **Use proper formatting** - Headers, code blocks, lists

### Deliverables
- Clear, accurate documentation
- Examples where appropriate
- Proper markdown formatting"#;

const DEFAULT_GENERIC_TEMPLATE: &str = r#"### General Guidelines

1. **Understand the task** - Read carefully before starting
2. **Follow conventions** - Match project patterns and style
3. **Be thorough** - Complete all aspects of the task
4. **Verify your work** - Check that everything works correctly
5. **Be concise** - Don't add unnecessary complexity

### Deliverables
- Task completed as described
- Working, tested changes"#;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_task_type_inference() {
        assert_eq!(TaskType::infer_from_text("Implement the auth system"), TaskType::Implementation);
        assert_eq!(TaskType::infer_from_text("Create user model"), TaskType::Implementation);
        assert_eq!(TaskType::infer_from_text("Add login button"), TaskType::Implementation);
        assert_eq!(TaskType::infer_from_text("Build the API"), TaskType::Implementation);

        assert_eq!(TaskType::infer_from_text("Review the PR"), TaskType::Review);
        assert_eq!(TaskType::infer_from_text("Check code quality"), TaskType::Review);

        assert_eq!(TaskType::infer_from_text("Test the login flow"), TaskType::Test);
        assert_eq!(TaskType::infer_from_text("Write unit tests"), TaskType::Test);

        assert_eq!(TaskType::infer_from_text("Research auth options"), TaskType::Research);
        assert_eq!(TaskType::infer_from_text("Investigate the issue"), TaskType::Research);

        assert_eq!(TaskType::infer_from_text("Fix the login bug"), TaskType::BugFix);
        assert_eq!(TaskType::infer_from_text("Resolve issue #123"), TaskType::BugFix);

        assert_eq!(TaskType::infer_from_text("Refactor the auth module"), TaskType::Refactor);
        assert_eq!(TaskType::infer_from_text("Cleanup old code"), TaskType::Refactor);

        assert_eq!(TaskType::infer_from_text("Document the API"), TaskType::Documentation);
        assert_eq!(TaskType::infer_from_text("Update README"), TaskType::Documentation);

        assert_eq!(TaskType::infer_from_text("Do something random"), TaskType::Generic);
    }

    #[test]
    fn test_template_selection() {
        let template = PromptTemplate::default();

        assert!(template.get_template(TaskType::Implementation).contains("Implementation"));
        assert!(template.get_template(TaskType::Review).contains("Review"));
        assert!(template.get_template(TaskType::Test).contains("Testing"));
    }

    #[test]
    fn test_minimal_template() {
        let template = PromptTemplate::minimal();
        assert!(template.implementation.len() < 100);
        assert!(template.review.len() < 100);
    }
}
