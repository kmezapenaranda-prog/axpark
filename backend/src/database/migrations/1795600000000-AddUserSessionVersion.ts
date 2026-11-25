import { MigrationInterface, QueryRunner } from "typeorm";

/** Versión de sesión por usuario: al cambiarla se invalidan sus tokens abiertos. */
export class AddUserSessionVersion1795600000000 implements MigrationInterface {
    name = 'AddUserSessionVersion1795600000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // IF NOT EXISTS: en local `synchronize` puede haber creado la columna antes.
        await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "session_version" integer NOT NULL DEFAULT 0`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "session_version"`);
    }
}
