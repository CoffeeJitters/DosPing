-- Add DELETE policy for appointments table
-- Allows business owners to delete their own appointments

CREATE POLICY "Users can delete own appointments"
  ON appointments FOR DELETE
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

