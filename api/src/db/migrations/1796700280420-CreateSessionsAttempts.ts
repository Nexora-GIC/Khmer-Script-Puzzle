import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateSessionsAttempts1796700280420 implements MigrationInterface {
    name = 'CreateSessionsAttempts1796700280420'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "sessions" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "child_id" uuid NOT NULL, "app_version" text NOT NULL, "current_question" jsonb, "started_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "ended_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_sessions" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_sessions_child" ON "sessions" ("child_id") `);
        await queryRunner.query(`CREATE TABLE "attempts" ("id" uuid NOT NULL, "session_id" uuid NOT NULL, "child_id" uuid NOT NULL, "word_id" text NOT NULL, "mode" text NOT NULL, "question" jsonb NOT NULL, "answer" jsonb NOT NULL, "correct" boolean NOT NULL, "slots" jsonb NOT NULL, "engine_version" text NOT NULL, "model_version" text NOT NULL, "content_version" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_attempts" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_attempts_child_created" ON "attempts" ("child_id", "created_at") `);
        await queryRunner.query(`ALTER TABLE "sessions" ADD CONSTRAINT "FK_sessions_child" FOREIGN KEY ("child_id") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "attempts" ADD CONSTRAINT "FK_attempts_session" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "attempts" ADD CONSTRAINT "FK_attempts_child" FOREIGN KEY ("child_id") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "attempts" DROP CONSTRAINT "FK_attempts_child"`);
        await queryRunner.query(`ALTER TABLE "attempts" DROP CONSTRAINT "FK_attempts_session"`);
        await queryRunner.query(`ALTER TABLE "sessions" DROP CONSTRAINT "FK_sessions_child"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_attempts_child_created"`);
        await queryRunner.query(`DROP TABLE "attempts"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_sessions_child"`);
        await queryRunner.query(`DROP TABLE "sessions"`);
    }

}
