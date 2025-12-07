require("dotenv").config();
const mysql = require("mysql2");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const path = require("path");

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// ============================
// CONEXÃO MYSQL
// ============================
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
});

db.connect((err) => {
    if (err) {
        console.error("Erro ao conectar ao MySQL:", err);
    } else {
        console.log("Conectado ao MySQL com sucesso!");
    }
});

// ============================
// ROTA CADASTRO DE USUÁRIO
// ============================
app.post('/cadastro', async (req, res) => {
    const { nome_completo, email, senha, senhaNovamente, isAdmin } = req.body;

    if (!nome_completo || !email || !senha || isAdmin === undefined) {
        return res.status(400).json({ erro: "Preencha todos os campos!" });
    }
    if (senha != senhaNovamente) {
        return res.status(400).json({ erro: "Digite senhas iguais" });
    }

    try {
        const valorAdmin = parseInt(isAdmin) == 0 ? 0 : 1;
        const senhaHash = await bcrypt.hash(senha, 10);

        const sql = "INSERT INTO usuario (email, nome_completo, senha, is_admin) VALUES (?, ?, ?, ?)";
        db.query(sql, [email, nome_completo, senhaHash, valorAdmin], (err) => {
            if (err) return res.status(500).json({ erro: "Erro ao conectar o banco de dados" });

            res.status(201).json({ mensagem: "Usuário cadastrado com sucesso" });
        });
    } catch (error) {
        res.status(500).json({ erro: "Erro interno no servidor" });
    }
});

// ============================
// LOGIN
// ============================
app.post('/login', async (req, res) => {
    const { email, senha } = req.body;

    if (!email || !senha) {
        return res.status(400).json({ erro: "Preencha todos os campos" });
    }

    const sql = "SELECT * FROM usuario WHERE email=?";
    db.query(sql, [email], async (err, results) => {
        if (err) return res.status(500).json({ erro: "Erro ao conectar no banco de dados" });
        if (results.length === 0) return res.status(400).json({ erro: "Usuário não encontrado" });

        const usuario = results[0];
        const senhaValida = await bcrypt.compare(senha, usuario.senha);

        if (!senhaValida) return res.status(400).json({ erro: "Senha incorreta!" });

        res.status(200).json({
            mensagem: "Login efetuado com sucesso",
            usuario: {
                id: usuario.id_usuario,
                nome: usuario.nome_completo,
                email: usuario.email,
                admin: usuario.is_admin
            }
        });
    });
});

// ============================
// CURSO
// ============================
app.post('/cadastroCurso', (req, res) => {
    const { nome, cargaHoraria, area, descricao } = req.body;

    if (!nome || !area) return res.status(400).json({ erro: "Preencha todos os campos" });
    if (isNaN(cargaHoraria)) return res.status(400).json({ erro: "Carga horária deve conter apenas números" });

    const carga = parseInt(cargaHoraria);
    const sql = "INSERT INTO curso (nome_curso, carga_horaria, area, descricao) VALUES (?, ?, ?, ?)";

    db.query(sql, [nome, carga, area, descricao], (err) => {
        if (err) return res.status(500).json({ erro: "Erro ao conectar ao banco de dados" });
        res.status(201).json({ mensagem: "Curso cadastrado com sucesso" });
    });
});

app.get("/curso", (req, res) => {
    const nome = req.query.nome;
    if (!nome) return res.status(400).json({ erro: "Informe o nome do curso" });

    const sql = "SELECT * FROM curso WHERE nome_curso = ?";
    db.query(sql, [nome], (err, results) => {
        if (err) return res.status(500).json({ erro: "Erro ao buscar curso" });
        if (results.length === 0) return res.status(404).json({ mensagem: "Curso não encontrado" });
        res.status(200).json(results[0]);
    });
});

// ============================
// SALA
// ============================
app.post('/cadastroSala', (req, res) => {
    const { nome_sala, tipo_sala, recursos_sala } = req.body;

    if (!nome_sala) return res.status(400).json({ erro: "Informe o nome da sala" });

    const sql = "INSERT INTO sala (nome_sala, tipo_sala, recursos_sala) VALUES (?, ?, ?)";
    db.query(sql, [nome_sala, tipo_sala, recursos_sala], (err, results) => {
        if (err) return res.status(500).json({ erro: "Erro ao cadastrar sala" });

        res.status(201).json({ mensagem: "Sala cadastrada com sucesso", id_sala: results.insertId });
    });
});

// ============================
// SOFTWARE
// ============================
app.post("/cadastroSoftware", (req, res) => {
    const { nome_software, observacao } = req.body;

    if (!nome_software) return res.status(400).json({ erro: "Informe o nome do software" });

    const sql = "INSERT INTO software (nome_software, observacao) VALUES (?, ?)";

    db.query(sql, [nome_software, observacao], (err) => {
        if (err) return res.status(500).json({ erro: "Erro ao cadastrar software" });

        res.status(201).json({ mensagem: "Software cadastrado com sucesso" });
    });
});

app.get("/softwares", (req, res) => {
    db.query("SELECT * FROM software", (err, results) => {
        if (err) return res.status(500).json({ erro: "Erro ao buscar softwares" });
        res.json(results);
    });
});

// ============================
// DISCIPLINA
// ============================
app.post("/cadastrarDisciplina", (req, res) => {
    const { nome_disciplina, ch_pratica, ch_teorica, id_curso_fk } = req.body;

    if (!nome_disciplina || ch_pratica == null || ch_teorica == null || !id_curso_fk) {
        return res.status(400).json({ erro: "Todos os campos são obrigatórios" });
    }

    const sql = `
        INSERT INTO disciplina (nome_disciplina, ch_pratica, ch_teorica, id_curso_fk)
        VALUES (?, ?, ?, ?)
    `;

    db.query(sql, [nome_disciplina, ch_pratica, ch_teorica, id_curso_fk], (err) => {
        if (err) return res.status(500).json({ erro: "Erro ao cadastrar disciplina" });
        res.json({ mensagem: "Disciplina cadastrada com sucesso!" });
    });
});

// ============================
// PROFESSOR
// ============================
app.post("/cadastroProfessor", (req, res) => {
    const { nome_professor, id_curso_fk, id_disciplina_fk } = req.body;

    if (!nome_professor || !id_curso_fk || !id_disciplina_fk) {
        return res.status(400).json({ erro: "Preencha todos os campos" });
    }

    const sql = `
        INSERT INTO professor (nome_professor, id_curso_fk, id_disciplina_fk)
        VALUES (?, ?, ?)
    `;

    db.query(sql, [nome_professor, id_curso_fk, id_disciplina_fk], (err) => {
        if (err) return res.status(500).json({ erro: "Erro ao cadastrar professor" });

        res.json({ mensagem: "Professor cadastrado com sucesso" });
    });
});

// ============================
// RELAÇÃO DISCIPLINA ↔ SOFTWARE
// ============================
app.post("/vincularSoftwareDisciplina", (req, res) => {
    const { id_disciplina, id_software } = req.body;

    if (!id_disciplina || !id_software) {
        return res.status(400).json({ erro: "Informe disciplina e software" });
    }

    const sql = `
        INSERT INTO disciplina_software (id_disciplina, id_software)
        VALUES (?, ?)
    `;

    db.query(sql, [id_disciplina, id_software], (err) => {
        if (err) return res.status(500).json({ erro: "Erro ao vincular software" });
        res.json({ mensagem: "Software vinculado à disciplina!" });
    });
});

// ============================
// RELAÇÃO DISCIPLINA ↔ SALA ↔ TURMA
// ============================
app.post("/vincularDisciplinaSalaTurma", (req, res) => {
    const { id_disciplina, id_turma, id_sala } = req.body;

    if (!id_disciplina || !id_turma || !id_sala) {
        return res.status(400).json({ erro: "Informe todos os campos" });
    }

    const sql = `
        INSERT INTO disciplina_turma_sala (id_disciplina, id_turma, id_sala)
        VALUES (?, ?, ?)
    `;

    db.query(sql, [id_disciplina, id_turma, id_sala], (err) => {
        if (err) return res.status(500).json({ erro: "Erro ao vincular" });
        res.json({ mensagem: "Disciplina vinculada com sucesso!" });
    });
});

// ============================
// TURMA - 
// ============================

// Criar turma
app.post("/cadastroTurma", (req, res) => {
  const { id_curso, numero_turma, modulo_ano, turno } = req.body;

  if (!id_curso || !numero_turma || !modulo_ano || !turno) {
    return res.status(400).json({ erro: "Todos os campos são obrigatórios (id_curso, numero_turma, modulo_ano, turno)" });
  }

  // valida turno
  const turnosValidos = ['matutino','diurno','noturno','integral'];
  if (!turnosValidos.includes(turno)) {
    return res.status(400).json({ erro: `Turno inválido. Valores válidos: ${turnosValidos.join(', ')}` });
  }

  // verifica se curso existe
  db.query("SELECT id_curso FROM curso WHERE id_curso = ?", [id_curso], (err, rows) => {
    if (err) {
      console.error("Erro ao verificar curso:", err);
      return res.status(500).json({ erro: "Erro ao verificar curso" });
    }
    if (rows.length === 0) {
      return res.status(400).json({ erro: "Curso informado não existe" });
    }

    const sql = `INSERT INTO turma (id_curso, numero_turma, modulo_ano, turno) VALUES (?, ?, ?, ?)`;
    db.query(sql, [id_curso, numero_turma, modulo_ano, turno], (err, result) => {
      if (err) {
        console.error("Erro ao inserir turma:", err);
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({ erro: "Já existe uma turma com esse número para o curso informado" });
        }
        return res.status(500).json({ erro: "Erro ao cadastrar turma", sqlError: err.sqlMessage });
      }
      res.status(201).json({ mensagem: "Turma criada com sucesso", id_turma: result.insertId });
    });
  });
});

// Listar todas as turmas (opcional filtro por curso)
app.get("/turmas", (req, res) => {
  const { id_curso } = req.query;
  let sql = `
    SELECT t.id_turma, t.id_curso, t.numero_turma, t.modulo_ano, t.turno, c.nome_curso
    FROM turma t
    LEFT JOIN curso c ON c.id_curso = t.id_curso
  `;
  const params = [];
  if (id_curso) {
    sql += " WHERE t.id_curso = ?";
    params.push(id_curso);
  }
  db.query(sql, params, (err, results) => {
    if (err) {
      console.error("Erro ao listar turmas:", err);
      return res.status(500).json({ erro: "Erro ao listar turmas" });
    }
    res.json(results);
  });
});

// ============================
// RELATÓRIO FINAL PARA O FRONT
// ============================
app.get("/relatorio-disciplinas", (req, res) => {
    const sql = `
        SELECT
            c.nome_curso AS curso,
            t.numero_turma AS codigo_turma,
            t.modulo_ano AS modulo,
            t.turno AS turno,
            d.nome_disciplina,
            d.carga_horaria,
            d.ch_pratica,
            d.ch_teorica,
            d.total_de_encontros,
            p.nome_professor,
            s.nome_sala,
            s.recursos_sala,
            GROUP_CONCAT(DISTINCT sw.nome_software SEPARATOR ', ') AS softwares_lab
        FROM disciplina d
        
        JOIN curso c ON c.id_curso = d.id_curso_fk
        JOIN disciplina_turma_sala dts ON dts.id_disciplina = d.id_disciplina
        JOIN turma t ON t.id_turma = dts.id_turma
        JOIN sala s ON s.id_sala = dts.id_sala
        
        LEFT JOIN professor p ON p.id_disciplina_fk = d.id_disciplina
        LEFT JOIN disciplina_software ds ON ds.id_disciplina = d.id_disciplina
        LEFT JOIN software sw ON sw.id_software = ds.id_software
        
        GROUP BY
            c.nome_curso,
            t.numero_turma,
            t.modulo_ano,
            t.turno,
            d.nome_disciplina,
            d.carga_horaria,
            d.ch_pratica,
            d.ch_teorica,
            d.total_de_encontros,
            p.nome_professor,
            s.nome_sala,
            s.recursos_sala;
    `;

    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ erro: "Erro ao gerar relatório" });
        res.json(results);
    });
});

// ============================
// SERVER
// ============================
app.listen(process.env.PORT, () => {
    console.log(`Servidor rodando na porta ${process.env.PORT}`);
});
