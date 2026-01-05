-- Migration: Allow custom message types in message_templates table
-- This removes the strict CHECK constraint on message_type to allow custom message types
-- beyond confirmation and reminder

-- Drop the existing constraint
ALTER TABLE message_templates 
DROP CONSTRAINT IF EXISTS message_templates_message_type_check;

-- The message_type column is now flexible and can accept any text value
-- This allows businesses to create custom message types like 'follow-up', 'promotion', etc.

