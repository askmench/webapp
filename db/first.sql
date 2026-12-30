-- https://mench.com/@4341 Interactions
-- The first interactions of a Mench: the entities the database itself knows by their ids (mench.typed in db/schema.sql), the
-- first link, which places Include under Follows, and the three types that say most things beside it (listed.js). The tests
-- that write a Mench begin from here. A new Mench does not: the Fork app gives it a copy of what this one holds.
-- What Mench is: https://mench.com/about
SELECT mench.append(12274, 12274, 12274, p_id => 12274, p_value => E'@Entities\n@\nEntities');
SELECT mench.append(12274, 12274, 12274, p_id => x.id, p_value => '@' || x.handle || E'\n\n' || x.handle)
  FROM (VALUES (12273, 'Intents'), (44395, 'Removals'), (4230, 'Include'), (32292, 'Follows'), (31777, 'Views'), (13550, 'Mentions'), (4486, 'Ideas')) AS x(id, handle);
SELECT mench.append(12274, 12274, 4230, p_id => 44396, p_entity_in => 32292, p_entity_out => 4230);
SELECT mench.append(12274, 12274, 12274, p_id => x.id, p_value => '@' || x.handle || E'\n\n' || x.handle) FROM (VALUES (3112531, 'ListIntent'), (44176, 'ViewEntity'), (3484679, 'Block')) AS x(id, handle);
SELECT mench.append(12274, 12274, 4230, p_id => x.id + 1, p_entity_in => x.kind, p_entity_out => x.id) FROM (VALUES (31777, 3112531), (32292, 44176), (32292, 3484679)) AS x(kind, id);
