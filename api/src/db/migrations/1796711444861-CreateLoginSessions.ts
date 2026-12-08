import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateLoginSessions1796711444861 implements MigrationInterface {
    name = 'CreateLoginSessions1796711444861'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "login_sessions" ("token_hash" text NOT NULL, "user_id" uuid, "child_id" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "CHK_login_sessions_one_owner" CHECK ((user_id IS NULL) <> (child_id IS NULL)), CONSTRAINT "PK_login_sessions" PRIMARY KEY ("token_hash"))`);
        await queryRunner.query(`CREATE INDEX "IDX_login_sessions_child" ON "login_sessions"  ("child_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_login_sessions_user" ON "login_sessions"  ("user_id") `);
        await queryRunner.query(`ALTER TABLE "login_sessions" ADD CONSTRAINT "FK_login_sessions_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "login_sessions" ADD CONSTRAINT "FK_login_sessions_child" FOREIGN KEY ("child_id") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "login_sessions" DROP CONSTRAINT "FK_login_sessions_child"`);
        await queryRunner.query(`ALTER TABLE "login_sessions" DROP CONSTRAINT "FK_login_sessions_user"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_login_sessions_user"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_login_sessions_child"`);
        await queryRunner.query(`DROP TABLE "login_sessions"`);
    }

}
