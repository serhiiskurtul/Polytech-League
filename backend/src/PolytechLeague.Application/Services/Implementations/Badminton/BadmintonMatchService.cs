using PolytechLeague.Domain.Entities.Badminton;
using Microsoft.Extensions.Logging;
using PolytechLeague.Application.Services.Interfaces.Badminton;
using PolytechLeague.Persistence.Database;
using Microsoft.EntityFrameworkCore;
using PolytechLeague.Application.Extensions;

namespace PolytechLeague.Application.Services.Implementations.Badminton;

public class BadmintonMatchService(
    ApplicationDbContext _dbcontext,
    ILogger<AbstractEntityService<BadmintonMatch>> _logger
) :
    AbstractEntityService<BadmintonMatch>(_dbcontext, _logger),
    IBadmintonMatchService
{
    public override async Task<IEnumerable<BadmintonMatch>> GetAllAsync(
        PolytechLeague.Domain.Params.FilterParams? filterParams = null,
        PolytechLeague.Domain.Params.SortParams? sortParams = null,
        CancellationToken cancellationToken = default)
    {
        return await _dbcontext.BadmintonMatches
            .Include(m => m.HomeTeam)
            .Include(m => m.AwayTeam)
            .Include(m => m.Player1)
            .Include(m => m.Player2)
            .Include(m => m.Sets)
            .Filter(filterParams)
            .Sort(sortParams)
            .ToListAsync(cancellationToken);
    }

    public override async Task<BadmintonMatch> GetByIdAsync(long id, CancellationToken cancellationToken = default)
    {
        var entity = await _dbcontext.BadmintonMatches
            .Include(m => m.HomeTeam)
            .Include(m => m.AwayTeam)
            .Include(m => m.Player1)
            .Include(m => m.Player2)
            .Include(m => m.Sets)
            .FirstOrDefaultAsync(m => m.Id == id, cancellationToken);

        if (entity == null)
        {
            throw new PolytechLeague.Domain.Exceptions.EntityNotFoundException(nameof(BadmintonMatch), id);
        }

        return entity;
    }

    public override async Task<BadmintonMatch> CreateAsync(BadmintonMatch entity, CancellationToken cancellationToken = default)
    {
        _logger.LogDebug("Creating badminton match.");
        
        _dbcontext.BadmintonMatches.Add(entity);
        await _dbcontext.SaveChangesAsync(cancellationToken);

        if (IsSingles(entity)) await RecalculateStandingsAsync(entity.EventId, cancellationToken);
        return entity;
    }

    public override async Task UpdateAsync(long id, BadmintonMatch newEntity, CancellationToken cancellationToken = default)
    {
        await base.UpdateAsync(id, newEntity, cancellationToken);
        var match = await _dbcontext.BadmintonMatches.AsNoTracking().FirstOrDefaultAsync(m => m.Id == id, cancellationToken);
        if (match != null && IsSingles(match)) await RecalculateStandingsAsync(match.EventId, cancellationToken);
    }

    public override async Task DeleteAsync(long id, CancellationToken cancellationToken = default)
    {
        var match = await _dbcontext.BadmintonMatches.AsNoTracking().FirstOrDefaultAsync(m => m.Id == id, cancellationToken);
        await base.DeleteAsync(id, cancellationToken);
        if (match != null && IsSingles(match)) await RecalculateStandingsAsync(match.EventId, cancellationToken);
    }

    private static bool IsSingles(BadmintonMatch m) => m.Player1Id != null && m.Player2Id != null;

    // Очки учасників рахуються з особистих матчів: 1 за перемогу, місце — за очками та різницею партій
    private async Task RecalculateStandingsAsync(long eventId, CancellationToken cancellationToken)
    {
        var matches = await _dbcontext.BadmintonMatches
            .AsNoTracking()
            .Where(m => m.EventId == eventId && m.Player1Id != null && m.Player2Id != null)
            .Select(m => new RacketStandings.MatchResult(
                m.Player1Id!.Value, m.Player2Id!.Value, m.HomeScore ?? 0, m.AwayScore ?? 0, m.WinnerPlayerId))
            .ToListAsync(cancellationToken);

        var table = RacketStandings.Calculate(matches);
        var participants = await _dbcontext.BadmintonEventParticipants
            .Where(p => p.EventId == eventId)
            .ToListAsync(cancellationToken);

        var rank = 1;
        foreach (var playerId in RacketStandings.Order(table, participants.Select(p => p.PlayerId)))
        {
            var participant = participants.First(p => p.PlayerId == playerId);
            participant.Points = table.TryGetValue(playerId, out var s) ? s.Points : 0;
            participant.Rank = rank++;
        }

        await _dbcontext.SaveChangesAsync(cancellationToken);
    }

    protected override void UpdateValues(BadmintonMatch oldEntity, BadmintonMatch newEntity)
    {
        oldEntity.HomeScore = newEntity.HomeScore;
        oldEntity.AwayScore = newEntity.AwayScore;
        oldEntity.WinnerPlayerId = newEntity.WinnerPlayerId;
        oldEntity.WinnerTeamId = newEntity.WinnerTeamId;
        oldEntity.Stage = newEntity.Stage;
        oldEntity.CourtNumber = newEntity.CourtNumber;
        oldEntity.SetsToWin = newEntity.SetsToWin;
    }
}
