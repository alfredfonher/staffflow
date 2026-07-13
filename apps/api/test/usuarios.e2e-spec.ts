import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import * as request from "supertest";
import { AppModule } from "@/app.module";
import { PrismaService } from "@/database/prisma.service";
import { JwtAuthGuard } from "@/common/guards/jwt-auth.guard";
import { Rol } from "@/common/types/enums";

describe("UsuariosController (e2e)", () => {
  let app: INestApplication;
  let prismaService: PrismaService;

  const requestUser = {
    userId: "usuarios-e2e-admin",
    username: "usuarios-e2e-admin",
    rol: Rol.ADMIN,
  };

  const mockJwtAuthGuard = {
    canActivate: jest.fn((context) => {
      context.switchToHttp().getRequest().user = requestUser;
      return true;
    }),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(mockJwtAuthGuard)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
        forbidNonWhitelisted: true,
      }),
    );

    await app.init();

    prismaService = moduleFixture.get<PrismaService>(PrismaService);
    await cleanupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
    await app.close();
  });

  beforeEach(() => {
    requestUser.rol = Rol.ADMIN;
    mockJwtAuthGuard.canActivate.mockClear();
  });

  async function cleanupTestData() {
    await prismaService.usuario.deleteMany({
      where: { username: { startsWith: "usuarios_e2e_" } },
    });
  }

  function createUserPayload(suffix = Date.now().toString()) {
    return {
      username: `usuarios_e2e_${suffix}`,
      email: `usuarios_e2e_${suffix}@example.com`,
      password: "SecurePass123",
      nombre: "Request",
      apellidos: "User",
      rol: Rol.OPERADOR,
      mustChangePassword: true,
      activo: true,
    };
  }

  it("allows ADMIN users to list usuarios", async () => {
    const response = await request(app.getHttpServer())
      .get("/usuarios")
      .expect(200);

    expect(response.body).toHaveProperty("data");
    expect(response.body).toHaveProperty("meta");
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  it("denies non-admin users", async () => {
    requestUser.rol = Rol.OPERADOR;

    const response = await request(app.getHttpServer())
      .get("/usuarios")
      .expect(403);

    expect(response.body.message).toBe(
      "No tiene permisos para realizar esta acción",
    );
  });

  it("denies non-admin users when getting a usuario by ID", async () => {
    requestUser.rol = Rol.OPERADOR;

    const response = await request(app.getHttpServer())
      .get("/usuarios/11111111-1111-4111-8111-111111111111")
      .expect(403);

    expect(response.body.message).toBe(
      "No tiene permisos para realizar esta acción",
    );
  });

  it("denies non-admin users when creating usuarios", async () => {
    requestUser.rol = Rol.OPERADOR;

    const response = await request(app.getHttpServer())
      .post("/usuarios")
      .send(createUserPayload("forbidden_create"))
      .expect(403);

    expect(response.body.message).toBe(
      "No tiene permisos para realizar esta acción",
    );
  });

  it("creates a user without exposing passwordHash", async () => {
    const response = await request(app.getHttpServer())
      .post("/usuarios")
      .send(createUserPayload("create_safe_response"))
      .expect(201);

    expect(response.body.username).toBe("usuarios_e2e_create_safe_response");
    expect(response.body).not.toHaveProperty("passwordHash");
  });

  it("normalizes observable create fields before returning the created user", async () => {
    const response = await request(app.getHttpServer())
      .post("/usuarios")
      .send({
        ...createUserPayload("normalization"),
        username: " usuarios_e2e_normalization ",
        email: "USUARIOS_E2E_NORMALIZATION@EXAMPLE.COM",
        nombre: " Request ",
        apellidos: " User ",
      })
      .expect(201);

    expect(response.body).toMatchObject({
      username: "usuarios_e2e_normalization",
      email: "usuarios_e2e_normalization@example.com",
      nombre: "Request",
      apellidos: "User",
    });
  });

  it("allows ADMIN users to get a usuario by ID", async () => {
    const created = await request(app.getHttpServer())
      .post("/usuarios")
      .send(createUserPayload("get_by_id_success"))
      .expect(201);

    const response = await request(app.getHttpServer())
      .get(`/usuarios/${created.body.id}`)
      .expect(200);

    expect(response.body).toMatchObject({
      id: created.body.id,
      username: "usuarios_e2e_get_by_id_success",
      email: "usuarios_e2e_get_by_id_success@example.com",
    });
    expect(response.body).not.toHaveProperty("passwordHash");
  });

  it("filters usuarios by search query", async () => {
    await request(app.getHttpServer())
      .post("/usuarios")
      .send(createUserPayload("search_match"))
      .expect(201);
    await request(app.getHttpServer())
      .post("/usuarios")
      .send(createUserPayload("search_other"))
      .expect(201);

    const response = await request(app.getHttpServer())
      .get("/usuarios?search=search_match")
      .expect(200);

    expect(response.body.meta.total).toBe(1);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toMatchObject({
      username: "usuarios_e2e_search_match",
      email: "usuarios_e2e_search_match@example.com",
    });
  });

  it("paginates usuarios with current query parameters", async () => {
    await request(app.getHttpServer())
      .post("/usuarios")
      .send(createUserPayload("pagination_one"))
      .expect(201);
    await request(app.getHttpServer())
      .post("/usuarios")
      .send(createUserPayload("pagination_two"))
      .expect(201);
    await request(app.getHttpServer())
      .post("/usuarios")
      .send(createUserPayload("pagination_three"))
      .expect(201);

    const response = await request(app.getHttpServer())
      .get("/usuarios?search=usuarios_e2e_pagination&page=2&limit=2")
      .expect(200);

    expect(response.body.meta).toMatchObject({
      total: 3,
      page: 2,
      limit: 2,
      totalPages: 2,
    });
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].username).toContain("usuarios_e2e_pagination");
  });

  it("returns 404 when an ADMIN requests a missing usuario by ID", async () => {
    const missingId = "11111111-1111-4111-8111-111111111111";

    const response = await request(app.getHttpServer())
      .get(`/usuarios/${missingId}`)
      .expect(404);

    expect(response.body.message).toBe("User not found");
  });

  it("rejects invalid usuario IDs before lookup", async () => {
    const response = await request(app.getHttpServer())
      .get("/usuarios/not-a-uuid")
      .expect(400);

    expect(response.body.message).toBe("Validation failed (uuid is expected)");
  });

  it("rejects invalid usuarios list query input", async () => {
    const response = await request(app.getHttpServer())
      .get("/usuarios?page=0")
      .expect(400);

    expect(response.body.message).toContain("page must not be less than 1");
  });

  it("rejects usuarios list requests above the limit boundary", async () => {
    const response = await request(app.getHttpServer())
      .get("/usuarios?limit=101")
      .expect(400);

    expect(response.body.message).toContain(
      "limit must not be greater than 100",
    );
  });

  it("rejects invalid create usuario request bodies", async () => {
    const response = await request(app.getHttpServer())
      .post("/usuarios")
      .send({
        ...createUserPayload("invalid_body"),
        email: "not-an-email",
        password: "short",
      })
      .expect(400);

    expect(response.body.message).toEqual(
      expect.arrayContaining([
        "Email must be valid",
        "Password must be at least 8 characters",
      ]),
    );
  });

  it("returns the duplicate-user error path", async () => {
    const payload = createUserPayload("duplicate_username");

    await request(app.getHttpServer())
      .post("/usuarios")
      .send(payload)
      .expect(201);

    const response = await request(app.getHttpServer())
      .post("/usuarios")
      .send(payload)
      .expect(409);

    expect(response.body.message).toBe("Username already exists");
  });

  it("returns the duplicate-email conflict path", async () => {
    await request(app.getHttpServer())
      .post("/usuarios")
      .send(createUserPayload("duplicate_email_owner"))
      .expect(201);

    const response = await request(app.getHttpServer())
      .post("/usuarios")
      .send({
        ...createUserPayload("duplicate_email_candidate"),
        email: "usuarios_e2e_duplicate_email_owner@example.com",
      })
      .expect(409);

    expect(response.body.message).toBe("Email already exists");
  });
});
