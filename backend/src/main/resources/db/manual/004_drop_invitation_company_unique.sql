-- Existing deployments created with the old @OneToOne company mapping have a
-- unique constraint on invitations.company_id. A company must be able to have
-- many pending invitations, so remove that constraint once.
--
-- Hibernate ddl-auto=update creates the corrected schema for new databases but
-- does not drop existing constraints. Apply this script manually to an existing
-- PostgreSQL database; it does not delete any rows.

DO $$
DECLARE
    constraint_name text;
BEGIN
    SELECT conname
    INTO constraint_name
    FROM pg_constraint
    WHERE conrelid = 'invitations'::regclass
      AND contype = 'u'
      AND conkey = ARRAY[
          (SELECT attnum FROM pg_attribute
           WHERE attrelid = 'invitations'::regclass AND attname = 'company_id')
      ];

    IF constraint_name IS NOT NULL THEN
        EXECUTE format('ALTER TABLE invitations DROP CONSTRAINT %I', constraint_name);
    END IF;
END $$;
