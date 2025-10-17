# Claude Code AI Development Setup Guide

**Last Updated:** October 14, 2025
**Project:** 2Seasons HVAC Platform
**Claude Code Version:** Latest

---

## Overview

This project is enhanced with **Claude Code** - an AI-powered development assistant that provides intelligent code generation, refactoring, testing, and documentation capabilities through custom commands and specialized agents.

### What's Installed

- **22 Custom Commands** - Slash commands for common development tasks
- **14 Specialized Agents** - AI experts for different domains
- **1 MCP Integration** - PostgreSQL direct access

---

## Table of Contents

1. [Installation](#installation)
2. [Custom Commands](#custom-commands)
3. [Specialized Agents](#specialized-agents)
4. [MCP Integrations](#mcp-integrations)
5. [Usage Examples](#usage-examples)
6. [Best Practices](#best-practices)
7. [Troubleshooting](#troubleshooting)

---

## Installation

### Prerequisites

- Claude Code CLI installed
- Access to the 2seasons project directory
- Basic understanding of Claude Code commands

### Directory Structure

```
/Users/mrizzo/Desktop/2seasons/
├── .claude/
│   ├── commands/          # 22 custom slash commands
│   ├── agents/            # 14 specialized AI agents
│   ├── settings.json      # Claude Code settings
│   └── history.jsonl      # Command history
```

### Verification

Check that all components are installed:

```bash
# List all commands
ls -la .claude/commands/

# List all agents
ls -la .claude/agents/

# Check MCP configuration
cat .mcp.json
```

---

## Custom Commands

All commands are accessed with the `/` prefix in Claude Code.

### Project Management

#### `/init-project`
Initialize new project structure with proper scaffolding.

**Usage:**
```
/init-project "customer loyalty program"
```

**Features:**
- Creates directory structure
- Sets up configuration files
- Initializes git repository
- Creates README template

---

#### `/create-prd`
Generate comprehensive Product Requirement Documents.

**Usage:**
```
/create-prd "mobile app booking feature"
```

**Output:**
- Problem statement
- User stories
- Acceptance criteria
- Technical requirements
- Success metrics

---

#### `/todo`
Manage project tasks and action items.

**Usage:**
```
/todo
```

**Features:**
- Task tracking
- Priority management
- Status updates
- Team assignment

---

### Development Commands

#### `/refactor-code [file-path]`
Intelligent code refactoring following best practices.

**Usage:**
```
/refactor-code src/lib/payment-processing.ts
```

**Process:**
1. Analyzes code structure
2. Identifies code smells
3. Suggests improvements
4. Implements refactoring
5. Runs tests
6. Creates git commit

---

#### `/generate-tests [file-path]`
Auto-generate comprehensive test suites.

**Usage:**
```
/generate-tests src/components/BookingWizard.tsx
```

**Generates:**
- Unit tests (Jest)
- Integration tests
- Edge case tests
- Mock implementations
- Test utilities

**Frameworks Supported:**
- Jest
- Vitest
- Cypress
- Playwright

---

#### `/bash-helper [topic]`
Quick reference for bash commands.

**Usage:**
```
/bash-helper "git workflow"
/bash-helper "docker commands"
/bash-helper "postgres backup"
```

**Provides:**
- Command syntax
- Common options
- Usage examples
- Safety warnings

---

#### `/all-tools`
Overview of all available development tools.

**Usage:**
```
/all-tools
```

**Shows:**
- Installed commands
- Available agents
- MCP integrations
- Quick start guide

---

#### `/prime [context]`
Prime Claude with project context for better responses.

**Usage:**
```
/prime "working on payment processing"
```

**Loads:**
- Project structure
- Recent changes
- Related files
- Dependencies

---

### Documentation Commands

#### `/update-docs [section]`
Update existing documentation files.

**Usage:**
```
/update-docs README.md
/update-docs "API section"
```

**Updates:**
- README.md
- API documentation
- Code comments
- Changelog

---

#### `/generate-api-documentation`
Generate API documentation from code.

**Usage:**
```
/generate-api-documentation
```

**Output:**
- Endpoint descriptions
- Request/response schemas
- Authentication requirements
- Example requests
- Error codes

---

#### `/create-onboarding-guide`
Create onboarding documentation for new developers.

**Usage:**
```
/create-onboarding-guide
```

**Includes:**
- Setup instructions
- Architecture overview
- Development workflow
- Testing guide
- Deployment process

---

#### `/create-architecture-documentation`
Generate system architecture documentation.

**Usage:**
```
/create-architecture-documentation
```

**Documents:**
- System components
- Data flows
- Technology stack
- Integration points
- Security model

---

#### `/docs-maintenance`
Maintain and update existing documentation.

**Usage:**
```
/docs-maintenance
```

**Tasks:**
- Find outdated docs
- Update screenshots
- Fix broken links
- Update version numbers
- Verify code examples

---

### Git Workflow Commands

#### `/create-pr [branch-name]`
Create pull request with comprehensive description.

**Usage:**
```
/create-pr
/create-pr feature/booking-reschedule
```

**Generates:**
- PR title
- Description
- Changes summary
- Test plan
- Screenshots (if UI changes)

---

#### `/code-review [file-path]`
Automated code review before committing.

**Usage:**
```
/code-review src/components/
/code-review .
```

**Checks:**
- Code style
- Best practices
- Security issues
- Performance concerns
- Test coverage

---

### Setup & Deployment Commands

#### `/design-database-schema [feature]`
Design database schema for new features.

**Usage:**
```
/design-database-schema "customer loyalty program"
```

**Generates:**
- Table definitions
- Relationships
- Indexes
- RLS policies
- Migration files

---

#### `/setup-docker-containers`
Configure Docker containerization.

**Usage:**
```
/setup-docker-containers
```

**Creates:**
- Dockerfile
- docker-compose.yml
- .dockerignore
- Environment configuration

---

#### `/add-changelog [entry]`
Add entries to CHANGELOG.md.

**Usage:**
```
/add-changelog "Added booking reschedule feature"
```

**Format:**
- Follows Keep a Changelog
- Groups by type (Added/Changed/Fixed)
- Includes version and date
- Links to PRs/issues

---

### Automation Commands

#### `/workflow-orchestrator [workflow-name]`
Create and manage complex automation workflows.

**Usage:**
```
/workflow-orchestrator "deployment pipeline"
```

**Features:**
- Task dependencies
- Parallel execution
- Error handling
- Notifications
- Scheduling

**Workflow Types:**
- CI/CD pipelines
- Data processing
- Backup automation
- Report generation

---

#### `/start [task]`
Quick orchestration starter.

**Usage:**
```
/start "testing workflow"
```

---

#### `/ultra-think [problem]`
Deep analysis mode for complex problems.

**Usage:**
```
/ultra-think "optimize database queries"
```

**Approach:**
- Comprehensive analysis
- Multiple perspectives
- Root cause investigation
- Solution proposals
- Risk assessment

---

## Specialized Agents

Agents are launched via the Task tool for autonomous work.

### Development Team Agents

#### `frontend-developer`
React/Next.js specialist for UI development.

**Specialties:**
- Component development
- State management
- Performance optimization
- Accessibility
- Responsive design

**Use For:**
- Building new UI features
- Component refactoring
- Performance tuning
- Accessibility audits

---

#### `mobile-developer`
Mobile app development specialist.

**Specialties:**
- React Native
- iOS/Android
- Mobile UI/UX
- Device APIs
- App optimization

---

#### `ui-ux-designer`
UI/UX design and user experience expert.

**Specialties:**
- Design systems
- User flows
- Wireframing
- Accessibility
- Visual design

---

### Development Tools Agents

#### `code-reviewer`
Code quality and best practices expert.

**Reviews:**
- Code style
- Design patterns
- SOLID principles
- Error handling
- Documentation

**Process:**
1. Analyzes code changes
2. Identifies issues
3. Suggests improvements
4. Prioritizes by severity
5. Provides examples

---

#### `debugger`
Debugging specialist for troubleshooting.

**Specialties:**
- Root cause analysis
- Stack trace interpretation
- Memory leak detection
- Performance profiling
- Error reproduction

---

#### `test-engineer` (26KB expertise)
Comprehensive testing specialist.

**Capabilities:**
- Test strategy design
- Unit test generation
- Integration testing
- E2E test automation
- Load testing
- Test coverage analysis

**Generates:**
- Test plans
- Test cases
- Mock data
- Test fixtures
- CI/CD test configs

---

#### `command-expert` (11KB expertise)
CLI and command-line tools specialist.

**Specialties:**
- Shell scripting
- CLI tool development
- Automation scripts
- System administration
- DevOps commands

---

### Data & AI Agents

#### `ai-engineer`
AI/ML engineering specialist.

**Specialties:**
- LLM integration
- Model deployment
- Prompt engineering
- AI pipeline design
- Model evaluation

---

#### `nlp-engineer` (23KB expertise)
Natural Language Processing expert.

**Capabilities:**
- Text processing
- Sentiment analysis
- Entity extraction
- Language models
- Text classification
- Conversational AI

---

### Database Agents

#### `database-admin`
Database administration specialist.

**Tasks:**
- Backup/restore
- User management
- Performance monitoring
- Security configuration
- Maintenance tasks

---

#### `database-architect` (21KB expertise)
Schema design and architecture expert.

**Specialties:**
- Schema design
- Data modeling
- Normalization
- Relationship design
- Migration planning
- Index strategy

**Delivers:**
- ER diagrams
- Table definitions
- Migration files
- RLS policies
- Performance indexes

---

#### `database-optimization`
Performance tuning specialist.

**Focus Areas:**
- Query optimization
- Index tuning
- Connection pooling
- Cache strategies
- Query plan analysis

---

### Expert Advisors

#### `architect-review`
System architecture guidance and review.

**Reviews:**
- System design
- Architecture patterns
- Scalability concerns
- Technology choices
- Integration strategies

---

### AI Specialists

#### `prompt-engineer`
Prompt engineering and optimization.

**Specialties:**
- Prompt design
- LLM optimization
- Few-shot learning
- Chain-of-thought
- Prompt testing

---

## MCP Integrations

### PostgreSQL Integration

Direct database access and querying capability.

**Configuration:**
```json
{
  "mcpServers": {
    "postgresql": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "POSTGRES_CONNECTION_STRING": "postgresql://..."
      }
    }
  }
}
```

**Usage:**
- Direct SQL queries
- Schema inspection
- Data analysis
- Migration testing

---

## Usage Examples

### Complete Workflows

#### 1. Building a New Feature

```bash
# Step 1: Plan the feature
/create-prd "customer review system"

# Step 2: Design database schema
/design-database-schema "reviews and ratings"

# Step 3: Generate initial code with frontend-developer agent
# (Launch via Task tool)

# Step 4: Generate tests
/generate-tests src/features/reviews/

# Step 5: Review code
/code-review src/features/reviews/

# Step 6: Update documentation
/update-docs "customer portal features"

# Step 7: Create PR
/create-pr feature/review-system
```

---

#### 2. Debugging Production Issue

```bash
# Step 1: Deep analysis
/ultra-think "payment failures on mobile devices"

# Step 2: Launch debugger agent for investigation
# (Launch via Task tool)

# Step 3: Query database for patterns
# (Use postgresql MCP integration)

# Step 4: Fix and test
/generate-tests src/lib/payment-processing.ts

# Step 5: Document fix
/add-changelog "Fixed mobile payment processing issue"
```

---

#### 3. Refactoring Legacy Code

```bash
# Step 1: Code review
/code-review src/legacy/booking-logic.ts

# Step 2: Refactor with best practices
/refactor-code src/legacy/booking-logic.ts

# Step 3: Launch test-engineer agent for comprehensive tests
# (Launch via Task tool)

# Step 4: Create PR with documentation
/create-pr refactor/booking-logic
```

---

## Best Practices

### When to Use Commands vs Agents

**Use Commands When:**
- Quick, focused tasks
- Following established patterns
- Routine operations
- Documentation updates

**Use Agents When:**
- Complex problem-solving
- Deep analysis required
- Multiple files/components
- Architectural decisions

---

### Agent Workflow Tips

1. **Be Specific**: Provide clear context and requirements
2. **One Task at a Time**: Don't overload agents with multiple unrelated tasks
3. **Review Output**: Always review and test agent-generated code
4. **Iterate**: Use follow-up questions to refine results

---

### Command Chaining

```bash
# Example: Complete feature workflow
/design-database-schema "feature-name"
# Review output, then:
/generate-tests src/features/feature-name
# Review tests, then:
/code-review src/features/feature-name
# If good, then:
/create-pr feature/feature-name
```

---

## Troubleshooting

### Commands Not Working

**Issue:** Slash command not recognized

**Solutions:**
1. Verify command exists: `ls .claude/commands/`
2. Restart Claude Code
3. Check command file format (must be `.md`)
4. Verify command syntax in file

---

### Agent Not Responding

**Issue:** Agent task hangs or fails

**Solutions:**
1. Check token budget remaining
2. Simplify task description
3. Break into smaller tasks
4. Check file permissions

---

### MCP Connection Issues

**Issue:** Cannot connect to PostgreSQL

**Solutions:**
1. Verify connection string in `.mcp.json`
2. Check database is running
3. Verify network access
4. Check MCP server logs

---

## Maintenance

### Updating Commands

```bash
# Pull latest commands from template repository
npx claude-code-templates@latest --command=<command-name> --yes
```

### Updating Agents

```bash
# Pull latest agents
npx claude-code-templates@latest --agent=<agent-name> --yes
```

### Backup Configuration

```bash
# Backup .claude directory
cp -r .claude .claude.backup

# Or create archive
tar -czf claude-backup-$(date +%Y%m%d).tar.gz .claude/
```

---

## Additional Resources

- **Claude Code Documentation**: https://docs.claude.com/claude-code
- **Template Repository**: https://github.com/davila7/claude-code-templates
- **Community Templates**: https://aitmpl.com
- **Project README**: `/README.md`
- **Architecture Docs**: `/docs/`

---

## Support

For issues or questions:
1. Check this documentation first
2. Review Claude Code official docs
3. Check project README
4. Contact development team

---

**Last Updated:** October 14, 2025
**Maintained By:** 2Seasons Development Team
