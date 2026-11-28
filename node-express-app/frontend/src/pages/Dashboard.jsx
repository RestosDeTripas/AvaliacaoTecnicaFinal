import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Edit3,
  GraduationCap,
  LoaderCircle,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import Swal from 'sweetalert2';

const initialTaskForm = {
  titulo: '',
  descricao: '',
  data_entrega: '',
  peso_avaliacao: '3',
  disciplina_id: '',
};

const ordenarPorPrioridade = (tarefas) =>
  [...tarefas].sort((a, b) => Number(b.prioridade || 0) - Number(a.prioridade || 0));

const formatarData = (data) => {
  if (!data) return 'Sem data';
  const partes = data.split('-');
  if (partes.length !== 3) return data;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
};

const classePrioridade = (tarefa) => {
  if (tarefa.status === 'Concluída') return 'bg-slate-100 text-slate-600 border-slate-200';
  const prioridade = Number(tarefa.prioridade || 0);
  if (prioridade >= 100) return 'bg-red-100 text-red-700 border-red-200';
  if (prioridade >= 50) return 'bg-amber-100 text-amber-800 border-amber-200';
  return 'bg-emerald-100 text-emerald-700 border-emerald-200';
};

const textoPrioridade = (tarefa) => {
  if (tarefa.status === 'Concluída') return 'Concluída';
  const prioridade = Number(tarefa.prioridade || 0);
  if (prioridade >= 100) return 'Alta prioridade';
  if (prioridade >= 50) return 'Média prioridade';
  return 'Prioridade normal';
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [disciplinas, setDisciplinas] = useState([]);
  const [tarefas, setTarefas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [salvandoDisciplina, setSalvandoDisciplina] = useState(false);
  const [salvandoTarefa, setSalvandoTarefa] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const [disciplinaForm, setDisciplinaForm] = useState({ nome: '', peso_avaliacao: '3' });
  const [tarefaForm, setTarefaForm] = useState(initialTaskForm);
  const [tarefaEmEdicao, setTarefaEmEdicao] = useState(null);

  useEffect(() => {
    let desmontado = false;

    const carregarDados = async () => {
      setCarregando(true);
      setErro('');

      try {
        const [disciplinasResposta, tarefasResposta] = await Promise.all([
          apiRequest('/disciplinas'),
          apiRequest('/tarefas'),
        ]);

        if (desmontado) return;
        setDisciplinas(Array.isArray(disciplinasResposta) ? disciplinasResposta : []);
        setTarefas(Array.isArray(tarefasResposta) ? ordenarPorPrioridade(tarefasResposta) : []);
      } catch (error) {
        if (!desmontado) setErro(error.message || 'Não foi possível carregar os dados.');
      } finally {
        if (!desmontado) setCarregando(false);
      }
    };

    carregarDados();
    return () => {
      desmontado = true;
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const cadastrarDisciplina = async (event) => {
    event.preventDefault();
    setErro('');
    setSucesso('');

    const nome = disciplinaForm.nome.trim();
    const peso = Number(disciplinaForm.peso_avaliacao);

    if (!nome) {
      const message = 'Informe o nome da disciplina.';
      setErro(message);
      await mostrarErro(new Error(message), message);
      return;
    }

    if (!Number.isInteger(peso) || peso < 1 || peso > 5) {
      const message = 'O peso da disciplina deve estar entre 1 e 5.';
      setErro(message);
      await mostrarErro(new Error(message), message);
      return;
    }

    setSalvandoDisciplina(true);
    try {
      const criada = await apiRequest('/disciplinas', {
        method: 'POST',
        body: { nome, peso_avaliacao: peso },
      });

      setDisciplinas((atuais) => [...atuais, criada].sort((a, b) => a.nome.localeCompare(b.nome)));
      setDisciplinaForm({ nome: '', peso_avaliacao: '3' });
      setSucesso('Disciplina cadastrada com sucesso.');
      await mostrarSucesso('Disciplina cadastrada');
    } catch (error) {
      const message = error.message || 'Não foi possível cadastrar a disciplina.';
      setErro(message);
      await mostrarErro(error, message);
    } finally {
      setSalvandoDisciplina(false);
    }
  };

  const enriquecerTarefa = (tarefa) => {
    const disciplina = disciplinas.find((item) => item.id === Number(tarefa.disciplina_id));
    return {
      ...tarefa,
      disciplina_nome: tarefa.disciplina_nome || disciplina?.nome || 'Disciplina',
    };
  };

  const cadastrarOuSalvarTarefa = async (event) => {
    event.preventDefault();
    setErro('');
    setSucesso('');

    const titulo = tarefaForm.titulo.trim();
    const disciplinaId = Number(tarefaForm.disciplina_id);
    const peso = Number(tarefaForm.peso_avaliacao);

    if (!titulo) {
      const message = 'Informe o título da tarefa.';
      setErro(message);
      await mostrarErro(new Error(message), message);
      return;
    }
    if (!tarefaForm.data_entrega) {
      const message = 'Informe a data de entrega.';
      setErro(message);
      await mostrarErro(new Error(message), message);
      return;
    }
    if (!Number.isInteger(peso) || peso < 1 || peso > 5) {
      const message = 'O peso da tarefa deve estar entre 1 e 5.';
      setErro(message);
      await mostrarErro(new Error(message), message);
      return;
    }
    if (!Number.isInteger(disciplinaId) || disciplinaId <= 0) {
      const message = 'Selecione uma disciplina.';
      setErro(message);
      await mostrarErro(new Error(message), message);
      return;
    }

    const corpo = {
      titulo,
      descricao: tarefaForm.descricao.trim(),
      data_entrega: tarefaForm.data_entrega,
      peso_avaliacao: peso,
      disciplina_id: disciplinaId,
    };

    setSalvandoTarefa(true);
    try {
      if (tarefaEmEdicao) {
        const atualizada = await apiRequest(`/tarefas/${tarefaEmEdicao.id}`, {
          method: 'PUT',
          body: corpo,
        });

        const enriquecida = enriquecerTarefa(atualizada);
        setTarefas((atuais) => ordenarPorPrioridade(
          atuais.map((item) => item.id === enriquecida.id ? { ...item, ...enriquecida } : item),
        ));
        setSucesso('Tarefa atualizada com sucesso.');
        await mostrarSucesso('Tarefa editada');
      } else {
        const criada = await apiRequest('/tarefas', {
          method: 'POST',
          body: corpo,
        });

        const enriquecida = enriquecerTarefa(criada);
        setTarefas((atuais) => ordenarPorPrioridade([...atuais, enriquecida]));
        setSucesso('Tarefa cadastrada com sucesso.');
        await mostrarSucesso('Tarefa cadastrada');
      }

      setTarefaEmEdicao(null);
      setTarefaForm(initialTaskForm);
    } catch (error) {
      const message = error.message || 'Não foi possível salvar a tarefa.';
      setErro(message);
      await mostrarErro(error, message);
    } finally {
      setSalvandoTarefa(false);
    }
  };

  const iniciarEdicao = (tarefa) => {
    setErro('');
    setSucesso('');
    setTarefaEmEdicao(tarefa);
    setTarefaForm({
      titulo: tarefa.titulo || '',
      descricao: tarefa.descricao || '',
      data_entrega: tarefa.data_entrega || '',
      peso_avaliacao: String(tarefa.peso_avaliacao),
      disciplina_id: String(tarefa.disciplina_id),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelarEdicao = () => {
    setTarefaEmEdicao(null);
    setTarefaForm(initialTaskForm);
    setErro('');
  };

  const alternarStatus = async (tarefa) => {
    setErro('');
    setSucesso('');

    const novoStatus = tarefa.status === 'Concluída' ? 'Pendente' : 'Concluída';
    try {
      const atualizada = await apiRequest(`/tarefas/${tarefa.id}`, {
        method: 'PUT',
        body: { status: novoStatus },
      });

      const enriquecida = enriquecerTarefa({ ...tarefa, ...atualizada });
      setTarefas((atuais) => ordenarPorPrioridade(
        atuais.map((item) => item.id === enriquecida.id ? enriquecida : item),
      ));
      const message = novoStatus === 'Concluída' ? 'Tarefa concluída.' : 'Tarefa reaberta.';
      setSucesso(message);
      await mostrarSucesso(novoStatus === 'Concluída' ? 'Tarefa concluída' : 'Tarefa reaberta');
    } catch (error) {
      const message = error.message || 'Não foi possível alterar o status da tarefa.';
      setErro(message);
      await mostrarErro(error, message);
    }
  };

  const excluirTarefa = async (tarefa) => {
    setErro('');
    setSucesso('');
    try {
      await apiRequest(`/tarefas/${tarefa.id}`, { method: 'DELETE' });
      setTarefas((atuais) => atuais.filter((item) => item.id !== tarefa.id));
      setSucesso('Tarefa excluída com sucesso.');
      await mostrarSucesso('Tarefa excluída');

      if (tarefaEmEdicao?.id === tarefa.id) cancelarEdicao();
    } catch (error) {
      setErro(error.message || 'Não foi possível excluir a tarefa.');
      await mostrarErro(error, error.message);
    }
  };

  const confirmarExclusao = async (tarefa) => {
    const result = await Swal.fire({
      title: 'Tem certeza?',
      text: 'Tem certeza que deseja excluir esta tarefa?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sim, excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
    });

    if (result.isConfirmed) {
      await excluirTarefa(tarefa);
    }
  };

  const mostrarSucesso = (title) => Swal.fire({
    toast: true,
    position: 'top-end',
    icon: 'success',
    title,
    showConfirmButton: false,
    timer: 1800,
    timerProgressBar: true,
  });

  const mostrarErro = (error, fallback) => {
    const message = error?.message || fallback;
    setErro?.(message);
    return Swal.fire({ icon: 'error', title: 'Erro', text: message });
  };

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-700">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Gerenciador Acadêmico</p>
              <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex min-w-0 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
              <UserRound className="h-4 w-4 shrink-0 text-slate-500" />
              <span className="truncate text-sm font-semibold text-slate-700">{user?.nome || 'Usuário'}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-4 w-4" />
              Sair
            </button>
          </div>
        </header>

        {(erro || sucesso) && (
          <div className={`mb-6 flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${
            erro ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`} role="alert">
            {erro ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>{erro || sucesso}</span>
          </div>
        )}

        <div className="mb-6 grid gap-6 lg:grid-cols-3">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-emerald-600" />
              <h2 className="font-bold text-slate-900">Nova disciplina</h2>
            </div>
            <form onSubmit={cadastrarDisciplina} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor="disciplina-nome">Nome</label>
                <input
                  id="disciplina-nome"
                  value={disciplinaForm.nome}
                  onChange={(event) => setDisciplinaForm((atual) => ({ ...atual, nome: event.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  placeholder="Ex.: Matemática"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor="disciplina-peso">Peso da avaliação</label>
                <select
                  id="disciplina-peso"
                  value={disciplinaForm.peso_avaliacao}
                  onChange={(event) => setDisciplinaForm((atual) => ({ ...atual, peso_avaliacao: event.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  {[1, 2, 3, 4, 5].map((peso) => <option key={peso} value={peso}>{peso}</option>)}
                </select>
              </div>
              <button
                type="submit"
                disabled={salvandoDisciplina}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {salvandoDisciplina ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Cadastrar disciplina
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-emerald-600" />
                <h2 className="font-bold text-slate-900">{tarefaEmEdicao ? 'Editar tarefa' : 'Nova tarefa'}</h2>
              </div>
              {tarefaEmEdicao && (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">Modo de edição</span>
              )}
            </div>

            <form onSubmit={cadastrarOuSalvarTarefa} className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor="tarefa-titulo">Título</label>
                <input
                  id="tarefa-titulo"
                  value={tarefaForm.titulo}
                  onChange={(event) => setTarefaForm((atual) => ({ ...atual, titulo: event.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  placeholder="Ex.: Entregar trabalho"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor="tarefa-disciplina">Disciplina</label>
                <select
                  id="tarefa-disciplina"
                  value={tarefaForm.disciplina_id}
                  onChange={(event) => setTarefaForm((atual) => ({ ...atual, disciplina_id: event.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="">Selecione uma disciplina</option>
                  {disciplinas.map((disciplina) => (
                    <option key={disciplina.id} value={disciplina.id}>{disciplina.nome}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor="tarefa-data">Data de entrega</label>
                <input
                  id="tarefa-data"
                  type="date"
                  value={tarefaForm.data_entrega}
                  onChange={(event) => setTarefaForm((atual) => ({ ...atual, data_entrega: event.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor="tarefa-peso">Peso da avaliação</label>
                <select
                  id="tarefa-peso"
                  value={tarefaForm.peso_avaliacao}
                  onChange={(event) => setTarefaForm((atual) => ({ ...atual, peso_avaliacao: event.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  {[1, 2, 3, 4, 5].map((peso) => <option key={peso} value={peso}>{peso}</option>)}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor="tarefa-descricao">Descrição</label>
                <textarea
                  id="tarefa-descricao"
                  rows="3"
                  value={tarefaForm.descricao}
                  onChange={(event) => setTarefaForm((atual) => ({ ...atual, descricao: event.target.value }))}
                  className="w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  placeholder="Detalhes da tarefa"
                />
              </div>

              <div className="flex flex-wrap gap-2 md:col-span-2">
                <button
                  type="submit"
                  disabled={salvandoTarefa}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {salvandoTarefa ? <LoaderCircle className="h-4 w-4 animate-spin" /> : tarefaEmEdicao ? <Edit3 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {tarefaEmEdicao ? 'Salvar alterações' : 'Cadastrar tarefa'}
                </button>

                {tarefaEmEdicao && (
                  <button
                    type="button"
                    onClick={cancelarEdicao}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <X className="h-4 w-4" />
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Lista acadêmica</p>
              <h2 className="text-xl font-bold text-slate-900">Tarefas</h2>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-600">{tarefas.length}</span>
          </div>

          {carregando ? (
            <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
              <LoaderCircle className="h-5 w-5 animate-spin" />
              Carregando tarefas...
            </div>
          ) : tarefas.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 py-12 text-center text-slate-500">
              Nenhuma tarefa cadastrada.
            </div>
          ) : (
            <div className="grid gap-4">
              {tarefas.map((tarefa) => (
                <article
                  key={tarefa.id}
                  className={`rounded-2xl border p-4 transition ${tarefa.status === 'Concluída' ? 'border-slate-200 bg-slate-50' : 'border-slate-200 bg-white hover:border-emerald-200'}`}
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <h3 className={`text-lg font-bold text-slate-900 ${tarefa.status === 'Concluída' ? 'line-through opacity-60' : ''}`}>
                          {tarefa.titulo}
                        </h3>
                        <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${classePrioridade(tarefa)}`}>
                          {textoPrioridade(tarefa)}
                        </span>
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                          Peso {tarefa.peso_avaliacao}
                        </span>
                        <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${
                          tarefa.status === 'Concluída'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}>
                          {tarefa.status}
                        </span>
                      </div>

                      {tarefa.descricao && <p className="mb-3 text-sm text-slate-600">{tarefa.descricao}</p>}

                      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <GraduationCap className="h-4 w-4 text-slate-400" />
                          {tarefa.disciplina_nome || disciplinas.find((item) => item.id === Number(tarefa.disciplina_id))?.nome || 'Disciplina'}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-4 w-4 text-slate-400" />
                          {formatarData(tarefa.data_entrega)}
                        </span>
                        <span className="font-medium">Prioridade: {Number(tarefa.prioridade || 0).toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 lg:justify-end">
                      <button
                        type="button"
                        onClick={() => alternarStatus(tarefa)}
                        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                          tarefa.status === 'Concluída'
                            ? 'border-slate-200 text-slate-700 hover:bg-slate-100'
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {tarefa.status === 'Concluída' ? 'Reabrir' : 'Concluir'}
                      </button>
                      <button
                        type="button"
                        onClick={() => iniciarEdicao(tarefa)}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <Edit3 className="h-4 w-4" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmarExclusao(tarefa)}
                        className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        Excluir
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
