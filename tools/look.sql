SELECT mench.append(2738, 2738, 12274, p_id => 7970506, p_value => E'@GenieHome\nfar fa-bell-concierge\nGenie Home\nThe home page of a site that shows what Genie does.') WHERE NOT EXISTS (SELECT 1 FROM mench.entities WHERE id = 7970506);
SELECT mench.append(2738, 2738, 12274, p_id => 3585139, p_value => E'@Genie\n🧞‍♂️\nTalk To Genie\n') WHERE NOT EXISTS (SELECT 1 FROM mench.entities WHERE id = 3585139);
SELECT mench.append(2738, 2738, 12274, p_id => 7687406, p_value => E'@GenieCommissionRate\nfar fa-percent\nGenie Commission Rate\n') WHERE NOT EXISTS (SELECT 1 FROM mench.entities WHERE id = 7687406);
SELECT mench.append(2738, 2738, 12274, p_id => 7687409, p_value => E'@TypicalPropertyManagerFee\nfar fa-percent\nTypical Property Manager Fee\n') WHERE NOT EXISTS (SELECT 1 FROM mench.entities WHERE id = 7687409);
SELECT mench.append(2738, 2738, 4230, p_entity_in => 14870, p_entity_out => 3585139, p_value => 'talktogenie.ai');
SELECT mench.append(2738, 2738, 4230, p_entity_in => 28621, p_entity_out => 3585139, p_value => 'https://s3foundation.s3.us-west-2.amazonaws.com/m/1e7ca96e6478e366a2f302c17401b6ca0302a1818edbf009b84ee345e1a87301.png');
SELECT mench.append(2738, 2738, 4230, p_entity_in => 3585139, p_entity_out => 7687406, p_value => '2.5%');
SELECT mench.append(2738, 2738, 4230, p_entity_in => 3585139, p_entity_out => 7687409, p_value => '15%');
SELECT id, handle, name FROM mench.entities WHERE id IN (7970506, 3585139, 7687406, 7687409);
