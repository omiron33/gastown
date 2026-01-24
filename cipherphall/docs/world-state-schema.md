# World State Schema (City Entities)

## Purpose
Define schema for city entities, transforms, and districts.

## WorldState
- id (string)
- created_at (timestamp)
- districts (array)
- entities (array)

## District
- id (string)
- name (string)
- type (enum: core, market, residential, decay)
- bounds (object)
- activity_level (enum: high, medium, low)

## Entity
- id (string)
- type (enum: building, prop, npc, marker)
- repo_id (string or null)
- district_id (string)
- transform (object: position, rotation, scale)
- state (object: health, activity)

