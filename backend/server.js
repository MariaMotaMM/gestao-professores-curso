require("dotenv").config();
const mysql = require("mysql2");
const express = require ('express');
const cors = require("cors");
const bcrypt = require('bcrypt');
const path = require('path');



const app= express();
app.use(express.json());
app.use(cors());

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

const db =mysql.createConnection({
    host:process.env.DB_HOST,
     user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
});

db.connect((err) => {
    if (err) {
        console.error("Erro ao  tentar conectar ao MySQL:", err);
    } else {
        console.log(" Conectado ao MySQL com sucesso!");
    }
});

app.post ('/cadastro', async (req,res)=>{
        const {nome_completo,email, senha, senhaNovamente,isAdmin}=req.body;
       
        if(!nome_completo || !email ||!senha || isAdmin ===undefined){
            return res.status(400).json({erro: "Preencha todos os campos!"})
        }
        if(senha!=senhaNovamente){
            return res.status(400).json({erro: "Digite senhas iguais"})
        }
        try{

         const valorAdmin = parseInt(isAdmin)== 0?0:1
         const senhaHash = await bcrypt.hash(senha, 10);   

         const sql= "INSERT INTO usuario (email,nome_completo,senha, is_admin) VALUES(?,?,?,?)"
         db.query(sql,[email,nome_completo,senhaHash,valorAdmin],(err,results)=>{
     if(err){
            return res.status(500).json({erro:"Erro ao conectar o banco de dados"})
         }
         res.status(201).json({ mensagem:"Usuário cadastrado com sucesso"})
         });
        }catch(error){
            res.status(500).json({erro:"Erro interno no servidor"})
        }
});
 app.post('/login', async (req, res)=>{
        const{email, senha}=req.body;

        if(!email|| !senha){
           return res.status(400).json({erro:"Preencha todos os campos"})
        }
        const sql ='SELECT * FROM usuario where email=?'
        db.query(sql,[email], async (err, results)=>{
             if (err){
                return res.status(500).json({erro: "Erro ao conectar no banco de dados"
                })
            }
                if(results.length===0){
                    return res.status(400).json({erro:"Usuario não encontrado"})
                }
          const usuario= results[0]

          const senhaValida= await bcrypt.compare(senha, usuario.senha)
            if(!senhaValida){
                return res.status(400).json({erro:"Senha incorreta!"})
            }
            res.status(200).json({mensagem:"Login efetuado com sucesso"})
          }
        )
    })

app.post('/cadastroCurso',async (req,res)=>{
    const{nome,cargaHoraria, area, descricao}=req.body
    
   if(!nome||!area){
    return res.status(400).json({erro:"Preencha todos os campos"})
   }
   if(isNaN(cargaHoraria)){
    return res.status(400).json({erro:"Carga horária deve conter apenas números"})
   }
  
    const carga= parseInt(cargaHoraria)
    
   const sql= "INSERT INTO curso (nome_curso,carga_horaria, area, descricao) values (?,?,?,?)"
   
    db.query(sql, [nome, carga, area, descricao], (err, results) => {
        if (err) {
            console.error(err); 
            return res.status(500).json({ erro: "Erro ao conectar ao banco de dados" });
        }
        return res.status(201).json({ mensagem: "Curso cadastrado com sucesso" });
    });
  



})

app.get('/curso', (req, res) => {
    const nome = req.query.nome; // Ex: /curso?nome=Matematica
    if (!nome) return res.status(400).json({ erro: "Informe o nome do curso" });

    const sql = "SELECT * FROM curso WHERE nome_curso = ?";
    db.query(sql, [nome], (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ erro: "Erro ao buscar curso" });
        }
        if (results.length === 0) {
            return res.status(404).json({ mensagem: "Curso não encontrado" });
        }
        res.status(200).json(results[0]); // retorna o curso encontrado
    });
});

app.post('/cadastroSala', (req, res) => {
    const { nome_sala, tipo_sala, recursos_sala } = req.body;

    if (!nome_sala) return res.status(400).json({ erro: "Informe o nome da sala" });

    const sql = "INSERT INTO sala (nome_sala, tipo_sala, recursos_sala) VALUES (?, ?, ?)";
    db.query(sql, [nome_sala, tipo_sala, recursos_sala], (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ erro: "Erro ao cadastrar a sala" });
        }
        res.status(201).json({ mensagem: "Sala cadastrada com sucesso", id_sala: results.insertId });
    });
});

app.post("/cadastrarDisciplina", (req, res) => {
    const { nome_disciplina, ch_pratica, ch_teorica, id_curso_fk } = req.body;

    if (!nome_disciplina || ch_pratica == null || ch_teorica == null || !id_curso_fk) {
        return res.status(400).json({ erro: "Todos os campos são obrigatórios" });
    }

    const sql = `
        INSERT INTO disciplina (nome_disciplina, ch_pratica, ch_teorica, id_curso_fk)
        VALUES (?, ?, ?, ?)
    `;

    db.query(sql, [nome_disciplina, ch_pratica, ch_teorica, id_curso_fk], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ erro: "Erro ao cadastrar disciplina" });
        }
        res.json({ mensagem: "Disciplina cadastrada com sucesso!" });
    });
});


app.get("/buscarCurso", (req, res) => {
    const nome = req.query.nome;
    const sql = `SELECT * FROM curso WHERE nome_curso = ?`;
    db.query(sql, [nome], (err, results) => {
        if (err) return res.status(500).json({ erro: "Erro ao buscar curso" });
        res.json(results[0] || null);
    });
});
app.listen(process.env.PORT, () => {
    console.log(`Servidor rodando na porta ${process.env.PORT}`);
});