using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sprint3.DTOs;
using Sprint3.Services.Interfaces;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using System.Security.Claims;

namespace Sprint3.Controllers
{
    [ApiController] // Indica que esta classe é um controlador de API
    [Route("api/[controller]")] // Define a rota base para os endpoints deste controlador (ex: api/produtos)
    [Authorize] // Exige que o usuário esteja autenticado para acessar os endpoints deste controlador
    public class ProdutosController : ControllerBase
    {
        private readonly IProdutoService _produtoService; // Dependência do serviço de produtos, injetada via construtor

        public ProdutosController(IProdutoService produtoService) // Construtor que recebe a dependência do serviço de produtos
        {
            _produtoService = produtoService;
        }

        [HttpGet] // Endpoint para listar todos os produtos
        public async Task<IActionResult> ListarTodos()
        {
            var produtos = await _produtoService.ListarTodosAsync();
            return Ok(produtos);
        }

        [HttpGet("{id}")] // Endpoint para obter um produto por ID
        public async Task<IActionResult> ObterPorId(int id)
        {
            var produto = await _produtoService.ObterPorIdAsync(id);
            if (produto == null)
                return NotFound(new { mensagem = "Produto não encontrado." });

            return Ok(produto);
        }

        [HttpPost] // Endpoint para criar um novo produto
        public async Task<IActionResult> Criar([FromBody] ProdutoRegistroDto dto)
        {
            var criado = await _produtoService.CriarAsync(dto);
            return CreatedAtAction(nameof(ObterPorId), new { id = criado.Id }, criado);
        }

        [HttpPut("{id}")] // Endpoint para atualizar um produto
        public async Task<IActionResult> Atualizar(int id, [FromBody] ProdutoRegistroDto dto)
        {
            var atualizado = await _produtoService.AtualizarAsync(id, dto);
            if (!atualizado)
                return NotFound(new { mensagem = "Produto não encontrado." });

            return NoContent();
        }

        [HttpDelete("{id}")] // Endpoint para remover um produto
        public async Task<IActionResult> Remover(int id)
        {
            var removido = await _produtoService.RemoverAsync(id);
            if (!removido)
                return NotFound(new { mensagem = "Produto não encontrado." });

            return NoContent();
        }

        // Endpoint para gerar relatório em PDF
        [HttpGet("relatorio-pdf")]
        public async Task<IActionResult> GerarRelatorioPdf()
        {
            var produtos = await _produtoService.ListarTodosAsync();

            var usuarioLogado = User.Identity?.Name
                ?? User.FindFirst(ClaimTypes.Name)?.Value // Tenta obter o nome do usuário a partir das claims
                ?? User.FindFirst("unique_name")?.Value // Algumas implementações usam "unique_name" para o nome do usuário
                ?? User.FindFirst("name")?.Value // Outras implementações podem usar "name"
                ?? User.FindFirst(ClaimTypes.Email)?.Value // Tenta obter o email do usuário a partir das claims
                ?? User.FindFirst("email")?.Value // Algumas implementações usam "email" para o email do usuário
                ?? "Usuário Autenticado"; // Valor padrão caso não seja possível obter o nome do usuário

            var pdfBytes = Document.Create(container => // Cria um documento PDF usando QuestPDF
            {
                container.Page(page => // Define a estrutura da página do PDF
                {
                    page.Size(PageSizes.A4); // Define o tamanho da página como A4
                    page.Margin(2, Unit.Centimetre); // Define a margem da página como 2 centímetros
                    page.DefaultTextStyle(x => x.FontSize(11)); // Define o estilo de texto padrão com tamanho 11

                    page.Header().Column(col => // Define o cabeçalho da página
                    {
                        col.Item().Text("Relatório de Estoque - Sprint 3")
                            .SemiBold().FontSize(18).FontColor(Colors.Blue.Darken2); // Define o título do relatório com estilo semi-negrito, tamanho 18 e cor azul escura

                        col.Item().PaddingTop(2).Text($"Emitido por: {usuarioLogado}") // Adiciona o nome do usuário que gerou o relatório com padding superior de 2 e estilo de texto padrão
                            .FontSize(10).FontColor(Colors.Grey.Darken2);
                    });

                    page.Content().PaddingVertical(10).Table(table => // Define o conteúdo da página como uma tabela com padding vertical de 10
                    {
                        table.ColumnsDefinition(columns => // Define a estrutura das colunas da tabela
                        {
                            columns.ConstantColumn(40);  // ID
                            columns.RelativeColumn(3);   // Nome
                            columns.RelativeColumn(4);   // Descrição
                            columns.RelativeColumn(2);   // Preço
                            columns.ConstantColumn(65);  // Estoque
                        });

                        table.Header(header => // Define o cabeçalho da tabela
                        {
                            header.Cell().Background(Colors.Grey.Lighten3).Padding(5).Text("ID").Bold();
                            header.Cell().Background(Colors.Grey.Lighten3).Padding(5).Text("Produto").Bold();
                            header.Cell().Background(Colors.Grey.Lighten3).Padding(5).Text("Descrição").Bold();
                            header.Cell().Background(Colors.Grey.Lighten3).Padding(5).Text("Preço").Bold();
                            header.Cell().Background(Colors.Grey.Lighten3).Padding(5).Text("Estoque").Bold();
                        });

                        foreach (var p in produtos) // Define as linhas da tabela para cada produto
                        {
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text(p.Id.ToString()); // Adiciona a célula com o ID do produto, com borda inferior, cor cinza clara e padding de 5
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text(p.Nome); // Adiciona a célula com o nome do produto, com borda inferior, cor cinza clara e padding de 5
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text(p.Descricao); // Adiciona a célula com a descrição do produto, com borda inferior, cor cinza clara e padding de 5
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text($"R$ {p.Preco:N2}"); // Adiciona a célula com o preço do produto formatado como moeda brasileira, com borda inferior, cor cinza clara e padding de 5
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text(p.Estoque.ToString()); // Adiciona a célula com o estoque do produto, com borda inferior, cor cinza clara e padding de 5
                        }
                    });

                    page.Footer().AlignRight().Text(x => // Define o rodapé da página alinhado à direita
                    {
                        x.Span("Gerado em " + DateTime.Now.ToString("dd/MM/yyyy HH:mm") + " | Página ");
                        x.CurrentPageNumber(); 
                    });
                });
            }).GeneratePdf();

            return File(pdfBytes, "application/pdf", "Relatorio_Estoque.pdf"); // Retorna o PDF gerado como um arquivo para download com o nome "Relatorio_Estoque.pdf"
        }
    }
}