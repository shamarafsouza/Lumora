import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  CalendarPlus,
  CalendarDays,
  Check,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  ChevronRight,
  Clock3,
  Flag,
  LoaderCircle,
  Sparkles,
  Users,
} from "lucide-react";

import { supabase } from "../lib/supabase";

import "./Dashboard.css";

type Cliente = {
  id: string;
  nome: string;
};

type Servico = {
  id: string;
  nome: string;
  preco: number;
};

type Agendamento = {
  id: string;
  cliente_id: string;
  servico_id: string;
  data: string;
  horario: string;
  status:
    | "confirmado"
    | "pendente"
    | "concluido"
    | "cancelado"
    | string;
};

type DashboardProps = {
  onNavigate: (
    page:
      | "agenda"
      | "financeiro"
      | "servicos"
      | "clientes"
      | "perfil"
  ) => void;
};

function formatarMoeda(valor: number) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarDataCompleta(data: Date) {
  return data.toLocaleDateString(
    "pt-BR",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
    }
  );
}

function obterSaudacao() {
  const hora =
    new Date().getHours();

  if (hora < 12) {
    return "Bom dia";
  }

  if (hora < 18) {
    return "Boa tarde";
  }

  return "Boa noite";
}

function formatarHorario(
  horario: string
) {
  return horario.slice(0, 5);
}

function formatarStatus(
  status: string
) {
  switch (status) {
    case "confirmado":
      return "Confirmado";

    case "pendente":
      return "Pendente";

    case "concluido":
      return "Concluído";

    case "cancelado":
      return "Cancelado";

    default:
      return status;
  }
}

export function Dashboard({
  onNavigate,
}: DashboardProps) {
  const [
    nomeProfissional,
    setNomeProfissional,
  ] = useState("Profissional");

  const [
    fotoUrl,
    setFotoUrl,
  ] = useState<string | null>(null);

  const [
    clientes,
    setClientes,
  ] = useState<Cliente[]>([]);

  const [
    servicos,
    setServicos,
  ] = useState<Servico[]>([]);

  const [
    agendamentos,
    setAgendamentos,
  ] = useState<Agendamento[]>([]);

  const [
    receitasMes,
    setReceitasMes,
  ] = useState(0);

  const [
    custosMes,
    setCustosMes,
  ] = useState(0);

  const [
    carregando,
    setCarregando,
  ] = useState(true);

  const [
    erro,
    setErro,
  ] = useState("");

  const [
    totais,
    setTotais,
  ] = useState({
    agendamentos: 0,
    atendimentos: 0,
    saidas: 0,
  });

  const [
    passosAberto,
    setPassosAberto,
  ] = useState(true);

  const hoje = useMemo(() => {
    const data = new Date();

    const ano =
      data.getFullYear();

    const mes = String(
      data.getMonth() + 1
    ).padStart(2, "0");

    const dia = String(
      data.getDate()
    ).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
  }, []);

  const dataAtual =
    useMemo(
      () => new Date(),
      []
    );

  const inicioMes =
    useMemo(() => {
      const data = new Date();

      data.setDate(1);
      data.setHours(
        0,
        0,
        0,
        0
      );

      return data.toISOString();
    }, []);

  const inicioProximoMes =
    useMemo(() => {
      const data = new Date();

      data.setMonth(
        data.getMonth() + 1,
        1
      );

      data.setHours(
        0,
        0,
        0,
        0
      );

      return data.toISOString();
    }, []);

  const inicioMesData =
    useMemo(() => {
      const data = new Date();

      return `${data.getFullYear()}-${String(
        data.getMonth() + 1
      ).padStart(2, "0")}-01`;
    }, []);

  const inicioProximoMesData =
    useMemo(() => {
      const data = new Date();

      data.setMonth(
        data.getMonth() + 1,
        1
      );

      return `${data.getFullYear()}-${String(
        data.getMonth() + 1
      ).padStart(2, "0")}-01`;
    }, []);

  async function carregarDashboard() {
    setCarregando(true);
    setErro("");

    try {
      const {
        data: { user },
      } =
        await supabase.auth.getUser();

      if (!user) {
        setErro(
          "Sua sessão expirou. Entre novamente."
        );

        return;
      }

      const nomeMetadata =
        user.user_metadata?.nome ||
        user.user_metadata?.name ||
        user.email?.split(
          "@"
        )[0] ||
        "Profissional";

      setNomeProfissional(
        nomeMetadata
      );

      // Busca a foto pessoal do profissional no perfil.
      // Se não houver registro/foto, o avatar usa a inicial do nome.
      const { data: perfilData } = await supabase
        .from("profiles")
        .select("foto_url")
        .eq("id", user.id)
        .maybeSingle();

      setFotoUrl(
        perfilData?.foto_url ||
        user.user_metadata?.foto_url ||
        null
      );

      const [
        clientesResponse,
        servicosResponse,
        agendamentosResponse,
        financeiroResponse,
        despesasResponse,
        totalAgendamentosResponse,
        totalFinanceiroResponse,
        totalDespesasResponse,
      ] = await Promise.all([
        supabase
          .from("clientes")
          .select("id, nome")
          .eq(
            "profissional_id",
            user.id
          )
          .order("nome", {
            ascending: true,
          }),

        supabase
          .from("servicos")
          .select(
            "id, nome, preco"
          )
          .eq(
            "profissional_id",
            user.id
          )
          .order("nome", {
            ascending: true,
          }),

        supabase
          .from("agendamentos")
          .select(
            "id, cliente_id, servico_id, data, horario, status"
          )
          .eq(
            "profissional_id",
            user.id
          )
          .eq(
            "data",
            hoje
          )
          .neq(
            "status",
            "cancelado"
          )
          .order("horario", {
            ascending: true,
          }),

        supabase
          .from(
            "financeiro_atendimentos"
          )
          .select(
            "valor_recebido, custo_material, created_at"
          )
          .eq(
            "profissional_id",
            user.id
          )
          .gte(
            "created_at",
            inicioMes
          )
          .lt(
            "created_at",
            inicioProximoMes
          ),

        supabase
          .from("despesas")
          .select(
            "valor, data"
          )
          .eq(
            "profissional_id",
            user.id
          )
          .gte(
            "data",
            inicioMesData
          )
          .lt(
            "data",
            inicioProximoMesData
          ),

        supabase
          .from("agendamentos")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq(
            "profissional_id",
            user.id
          ),

        supabase
          .from("financeiro_atendimentos")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq(
            "profissional_id",
            user.id
          ),

        supabase
          .from("despesas")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq(
            "profissional_id",
            user.id
          ),
      ]);

      if (clientesResponse.error) {
        throw clientesResponse.error;
      }

      if (servicosResponse.error) {
        throw servicosResponse.error;
      }

      if (
        agendamentosResponse.error
      ) {
        throw agendamentosResponse.error;
      }

      if (
        financeiroResponse.error
      ) {
        throw financeiroResponse.error;
      }

      if (
        despesasResponse.error
      ) {
        throw despesasResponse.error;
      }

      if (
        totalAgendamentosResponse.error
      ) {
        throw totalAgendamentosResponse.error;
      }

      if (
        totalFinanceiroResponse.error
      ) {
        throw totalFinanceiroResponse.error;
      }

      if (
        totalDespesasResponse.error
      ) {
        throw totalDespesasResponse.error;
      }

      const receitas =
        (
          financeiroResponse.data ??
          []
        ).reduce(
          (total, item) =>
            total +
            Number(
              item.valor_recebido ??
                0
            ),
          0
        );

      const materiais =
        (
          financeiroResponse.data ??
          []
        ).reduce(
          (total, item) =>
            total +
            Number(
              item.custo_material ??
                0
            ),
          0
        );

      const despesas =
        (
          despesasResponse.data ??
          []
        ).reduce(
          (total, item) =>
            total +
            Number(
              item.valor ?? 0
            ),
          0
        );

      setReceitasMes(
        receitas
      );

      setCustosMes(
        materiais + despesas
      );

      setClientes(
        clientesResponse.data ??
          []
      );

      setServicos(
        servicosResponse.data ??
          []
      );

      setAgendamentos(
        agendamentosResponse.data ??
          []
      );

      setTotais({
        agendamentos:
          totalAgendamentosResponse.count ??
          0,
        atendimentos:
          totalFinanceiroResponse.count ??
          0,
        saidas:
          totalDespesasResponse.count ??
          0,
      });
    } catch (error) {
      console.error(
        "Erro ao carregar dashboard:",
        error
      );

      setErro(
        "Não foi possível carregar os dados do seu dashboard."
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDashboard();
  }, []);

  const clientesMap =
    useMemo(() => {
      const mapa =
        new Map<
          string,
          Cliente
        >();

      clientes.forEach(
        (cliente) => {
          mapa.set(
            cliente.id,
            cliente
          );
        }
      );

      return mapa;
    }, [clientes]);

  const servicosMap =
    useMemo(() => {
      const mapa =
        new Map<
          string,
          Servico
        >();

      servicos.forEach(
        (servico) => {
          mapa.set(
            servico.id,
            servico
          );
        }
      );

      return mapa;
    }, [servicos]);

  const proximosAtendimentos =
    useMemo(() => {
      return agendamentos.filter(
        (agendamento) =>
          agendamento.status !==
          "concluido"
      );
    }, [agendamentos]);

  const proximoAtendimento =
    proximosAtendimentos[0];

  const faturamentoPrevisto =
    useMemo(() => {
      return agendamentos
        .filter(
          (agendamento) =>
            agendamento.status ===
              "confirmado" ||
            agendamento.status ===
              "pendente"
        )
        .reduce(
          (
            total,
            agendamento
          ) => {
            const servico =
              servicosMap.get(
                agendamento.servico_id
              );

            return (
              total +
              Number(
                servico?.preco ??
                  0
              )
            );
          },
          0
        );
    }, [
      agendamentos,
      servicosMap,
    ]);

  const resultadoMes =
    receitasMes -
    custosMes;

  const passos = [
    {
      id: "cliente",
      titulo: "Cadastrar sua primeira cliente",
      descricao: "Nome e WhatsApp para os lembretes",
      feito: clientes.length > 0,
      destino: "clientes" as const,
    },
    {
      id: "servico",
      titulo: "Cadastrar seu primeiro serviço",
      descricao: "Nome, duração e preço",
      feito: servicos.length > 0,
      destino: "servicos" as const,
    },
    {
      id: "horario",
      titulo: "Marcar seu primeiro horário",
      descricao: "Toque em um horário livre na Agenda",
      feito: totais.agendamentos > 0,
      destino: "agenda" as const,
    },
    {
      id: "atendimento",
      titulo: "Concluir um atendimento",
      descricao: "Ele vira uma entrada no Financeiro",
      feito: totais.atendimentos > 0,
      destino: "agenda" as const,
    },
    {
      id: "saida",
      titulo: "Registrar uma saída",
      descricao: "Anote um gasto do seu negócio",
      feito: totais.saidas > 0,
      destino: "financeiro" as const,
    },
  ];

  const passosFeitos =
    passos.filter((passo) => passo.feito).length;

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <span className="dashboard-brand">
            LUMORA
          </span>

          <h1>
            {obterSaudacao()},{" "}
            <strong>
              {nomeProfissional}
            </strong>{" "}
            ✨
          </h1>

          <p>
            {formatarDataCompleta(
              dataAtual
            )}
          </p>
        </div>

        <button
          type="button"
          className="dashboard-avatar dashboard-avatar-button"
          onClick={() =>
            onNavigate("perfil")
          }
          aria-label="Abrir perfil"
          title="Meu perfil"
        >
          {fotoUrl ? (
            <img
              src={fotoUrl}
              alt={`Foto de ${nomeProfissional}`}
              onError={() => setFotoUrl(null)}
              style={{
                width: "100%",
                height: "100%",
                display: "block",
                objectFit: "cover",
                borderRadius: "50%",
              }}
            />
          ) : (
            nomeProfissional
              .charAt(0)
              .toUpperCase()
          )}
        </button>
      </header>

      {erro && (
        <div className="dashboard-error">
          <span>{erro}</span>

          <button
            onClick={
              carregarDashboard
            }
          >
            Tentar novamente
          </button>
        </div>
      )}

      {carregando ? (
        <div className="dashboard-loading">
          <LoaderCircle
            className="spin"
            size={25}
          />

          <span>
            Carregando seu dia...
          </span>
        </div>
      ) : (
        <>
          {passosFeitos < passos.length && (
            <section className="first-steps">
              <button
                type="button"
                className="first-steps-header"
                onClick={() =>
                  setPassosAberto((aberto) => !aberto)
                }
                aria-expanded={passosAberto}
              >
                <div className="first-steps-icon">
                  <Flag size={18} />
                </div>

                <div className="first-steps-title">
                  <div className="first-steps-row">
                    <strong>Primeiros passos</strong>

                    <span>
                      {passosFeitos} de {passos.length}
                    </span>
                  </div>

                  <div className="first-steps-bar">
                    <i
                      style={{
                        width: `${
                          (passosFeitos / passos.length) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <ChevronDown
                  size={18}
                  className={
                    passosAberto ? "aberto" : ""
                  }
                />
              </button>

              {passosAberto && (
                <ul className="first-steps-list">
                  {passos.map((passo) => (
                    <li
                      key={passo.id}
                      className={
                        passo.feito ? "feito" : ""
                      }
                    >
                      <span className="first-steps-check">
                        {passo.feito && (
                          <Check size={13} />
                        )}
                      </span>

                      <div>
                        <strong>
                          {passo.titulo}
                        </strong>

                        <small>
                          {passo.descricao}
                        </small>
                      </div>

                      {!passo.feito && (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(
                              passo.destino
                            )
                          }
                        >
                          Fazer
                          <ChevronRight size={13} />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section className="next-section">
            <div className="section-heading">
              <div>
                <span className="section-eyebrow">
                  SEU DIA
                </span>

                <h2>
                  Próximo atendimento
                </h2>
              </div>

              <button
                className="section-link"
                onClick={() =>
                  onNavigate(
                    "agenda"
                  )
                }
              >
                Ver agenda
                <ChevronRight
                  size={15}
                />
              </button>
            </div>

            {proximoAtendimento ? (
              <button
                className="next-appointment"
                onClick={() =>
                  onNavigate(
                    "agenda"
                  )
                }
              >
                <div className="next-time">
                  <Clock3
                    size={16}
                  />

                  <strong>
                    {formatarHorario(
                      proximoAtendimento.horario
                    )}
                  </strong>
                </div>

                <div className="next-info">
                  <strong>
                    {
                      clientesMap.get(
                        proximoAtendimento.cliente_id
                      )?.nome
                    }
                  </strong>

                  <span>
                    {
                      servicosMap.get(
                        proximoAtendimento.servico_id
                      )?.nome
                    }
                  </span>
                </div>

                <span
                  className={`appointment-status ${proximoAtendimento.status}`}
                >
                  {formatarStatus(
                    proximoAtendimento.status
                  )}
                </span>
              </button>
            ) : (
              <button
                className="next-empty"
                onClick={() =>
                  onNavigate(
                    "agenda"
                  )
                }
              >
                <div className="empty-icon">
                  <CalendarDays
                    size={22}
                  />
                </div>

                <div>
                  <strong>
                    Nenhum atendimento restante hoje
                  </strong>

                  <span>
                    Sua agenda está livre por enquanto.
                  </span>
                </div>

                <ChevronRight
                  size={18}
                />
              </button>
            )}
          </section>

          <section className="dashboard-metrics">
            <div className="dashboard-metric">
              <div className="metric-icon wine">
                <CalendarDays
                  size={18}
                />
              </div>

              <span>Hoje</span>

              <strong>
                {agendamentos.length}
              </strong>

              <small>
                {agendamentos.length ===
                1
                  ? "atendimento"
                  : "atendimentos"}
              </small>
            </div>

            <div className="dashboard-metric">
              <div className="metric-icon green">
                <ChartNoAxesColumnIncreasing
                  size={18}
                />
              </div>

              <span>
                Previsto hoje
              </span>

              <strong className="metric-money">
                {formatarMoeda(
                  faturamentoPrevisto
                )}
              </strong>

              <small>
                faturamento
              </small>
            </div>
          </section>

          <section className="dashboard-finance">
            <div className="section-heading">
              <div>
                <span className="section-eyebrow">
                  ESTE MÊS
                </span>

                <h2>
                  Visão financeira
                </h2>
              </div>

              <button
                className="section-link"
                onClick={() =>
                  onNavigate(
                    "financeiro"
                  )
                }
              >
                Ver financeiro
                <ChevronRight
                  size={15}
                />
              </button>
            </div>

            <div className="dashboard-finance-grid">
              <div className="dashboard-finance-card">
                <span>
                  Receitas
                </span>

                <strong>
                  {formatarMoeda(
                    receitasMes
                  )}
                </strong>
              </div>

              <div className="dashboard-finance-card">
                <span>
                  Custos
                </span>

                <strong>
                  {formatarMoeda(
                    custosMes
                  )}
                </strong>
              </div>

              <div className="dashboard-finance-card destaque">
                <span>
                  Resultado
                </span>

                <strong>
                  {formatarMoeda(
                    resultadoMes
                  )}
                </strong>
              </div>
            </div>
          </section>

          <section className="quick-section">
            <div className="section-heading simple">
              <div>
                <span className="section-eyebrow">
                  ACESSO RÁPIDO
                </span>

                <h2>
                  O que você precisa?
                </h2>
              </div>
            </div>

            <div className="quick-actions">
              <button
                onClick={() =>
                  onNavigate(
                    "agenda"
                  )
                }
              >
                <div className="quick-icon wine">
                  <CalendarPlus
                    size={20}
                  />
                </div>

                <span>
                  Novo
                  <strong>
                    atendimento
                  </strong>
                </span>

                <ChevronRight
                  size={16}
                />
              </button>

              <button
                onClick={() =>
                  onNavigate(
                    "clientes"
                  )
                }
              >
                <div className="quick-icon beige">
                  <Users
                    size={20}
                  />
                </div>

                <span>
                  Gerenciar
                  <strong>
                    clientes
                  </strong>
                </span>

                <ChevronRight
                  size={16}
                />
              </button>

              <button
                onClick={() =>
                  onNavigate(
                    "servicos"
                  )
                }
              >
                <div className="quick-icon gold">
                  <Sparkles
                    size={20}
                  />
                </div>

                <span>
                  Gerenciar
                  <strong>
                    serviços
                  </strong>
                </span>

                <ChevronRight
                  size={16}
                />
              </button>

              <button
                onClick={() =>
                  onNavigate(
                    "financeiro"
                  )
                }
              >
                <div className="quick-icon green">
                  <ChartNoAxesColumnIncreasing
                    size={20}
                  />
                </div>

                <span>
                  Ver
                  <strong>
                    financeiro
                  </strong>
                </span>

                <ChevronRight
                  size={16}
                />
              </button>
            </div>
          </section>

          <section className="today-section">
            <div className="section-heading">
              <div>
                <span className="section-eyebrow">
                  AGENDA DE HOJE
                </span>

                <h2>
                  Seus atendimentos
                </h2>
              </div>

              <span className="today-count">
                {agendamentos.length}
              </span>
            </div>

            {agendamentos.length ===
            0 ? (
              <div className="today-empty">
                <CalendarDays
                  size={20}
                />

                <span>
                  Você ainda não possui
                  atendimentos agendados
                  para hoje.
                </span>
              </div>
            ) : (
              <div className="today-list">
                {agendamentos
                  .slice(0, 5)
                  .map(
                    (
                      agendamento
                    ) => {
                      const cliente =
                        clientesMap.get(
                          agendamento.cliente_id
                        );

                      const servico =
                        servicosMap.get(
                          agendamento.servico_id
                        );

                      return (
                        <button
                          className="today-card"
                          key={
                            agendamento.id
                          }
                          onClick={() =>
                            onNavigate(
                              "agenda"
                            )
                          }
                        >
                          <span className="today-time">
                            {formatarHorario(
                              agendamento.horario
                            )}
                          </span>

                          <div className="today-client">
                            <strong>
                              {cliente?.nome ||
                                "Cliente"}
                            </strong>

                            <span>
                              {servico?.nome ||
                                "Serviço"}
                            </span>
                          </div>

                          <div className="today-price">
                            <strong>
                              {formatarMoeda(
                                Number(
                                  servico?.preco ??
                                    0
                                )
                              )}
                            </strong>

                            <small
                              className={
                                agendamento.status
                              }
                            >
                              {formatarStatus(
                                agendamento.status
                              )}
                            </small>
                          </div>
                        </button>
                      );
                    }
                  )}
              </div>
            )}
          </section>

          <section className="dashboard-summary">
            <div>
              <Users
                size={18}
              />

              <div>
                <strong>
                  {clientes.length}
                </strong>

                <span>
                  {clientes.length ===
                  1
                    ? "cliente cadastrado"
                    : "clientes cadastrados"}
                </span>
              </div>
            </div>

            <div>
              <Sparkles
                size={18}
              />

              <div>
                <strong>
                  {servicos.length}
                </strong>

                <span>
                  {servicos.length ===
                  1
                    ? "serviço cadastrado"
                    : "serviços cadastrados"}
                </span>
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
