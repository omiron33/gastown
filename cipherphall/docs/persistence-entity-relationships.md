# MVP Entity List & Relationships

## Entities
- Player
- PlayerProgression
- QuestTemplate
- QuestInstance
- ObjectiveTemplate
- ObjectiveInstance
- RewardBundle
- Repo
- CityEntity
- WorldSnapshot
- AgentRun
- EventLog

## Relationships
- Player 1:1 PlayerProgression
- QuestTemplate 1:N ObjectiveTemplate
- QuestTemplate 1:1 RewardBundle
- Player 1:N QuestInstance
- QuestInstance 1:N ObjectiveInstance
- Repo 1:N CityEntity
- WorldSnapshot 1:N CityEntity
- Player 1:N AgentRun
- AgentRun 1:N EventLog

## Notes
- WorldSnapshot captures a point-in-time city entity list per scan.
- EventLog is append-only for agent lifecycle and quest outcomes.

