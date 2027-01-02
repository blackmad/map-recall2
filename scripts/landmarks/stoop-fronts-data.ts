import type {StoopOpening} from './stoop-fronts';

/**
 * What stands in the stone front under each raised stoop, one list a stoop in the order its builder draws them; an empty list
 * is a closed stone wall. Read from two street panoramas of each (2021 to 2025) on 2 January 2027. Sizes in metres, `t` from
 * the middle of the landing, `y` the foot of a window over the pavement. The straightened photos showed the fronts a fifth too
 * small; the sizes here have that made up for.
 */
export const STOOP_FRONTS: Readonly<Record<string, readonly (readonly StoopOpening[])[]>> = {
  'brouwersgracht-122-134': [[], [], []],
  'driekoningenstraat-1-17': [
    [],
    [{kind: 'door', w: 0.85, h: 1.1}],
    [],
  ],
  'geldersekade-2-16': [[]],
  'groenburgwal-45-73': [
    [{kind: 'bars', w: 1.1, h: 1.1, y: 0.3}],
    [{kind: 'door', w: 0.95, h: 1.55}],
  ],
  'herengracht-141-147': [
    [{kind: 'bars', w: 0.95, h: 0.85, y: 0.25}],
  ],
  'herengracht-169-177': [
    [{kind: 'door', w: 0.85, h: 1.55}],
    [{kind: 'doors', w: 1.1, h: 1.3}],
    [],
    [],
  ],
  'herengracht-174-184': [
    [],
    [{kind: 'doors', w: 1.4, h: 1.3}],
  ],
  'herengracht-211': [[]],
  'herengracht-219-221': [[]],
  'herengracht-304-318': [
    [{kind: 'doors', w: 1.2, h: 1.45, leaf: '#7a4a24'}],
    [],
    [],
    [],
    [],
    [],
    [],
  ],
  'herengracht-325-329': [
    [{kind: 'door', w: 0.85, h: 1.45, leaf: '#6d7a86'}],
  ],
  'herengracht-331-335': [
    [{kind: 'door', w: 1.1, h: 1.8, leaf: '#26335c'}],
    [],
    [],
  ],
  'herengracht-339-351': [
    [{kind: 'door', w: 0.95, h: 1.7}],
    [{kind: 'iron1', w: 0.95, h: 1.7}],
  ],
  'herengracht-357-361': [
    [],
    [{kind: 'iron1', w: 0.95, h: 1.55}],
    [],
  ],
  'herengracht-416-420': [
    [],
    [{kind: 'lights', w: 1.1, h: 1.8}],
    [{kind: 'doors', w: 0.95, h: 1.55}],
  ],
  'herengracht-434-446': [
    [{kind: 'iron', w: 1.9, h: 2.3}],
    [{kind: 'iron', w: 1.3, h: 2.05}],
    [{kind: 'doors', w: 2.05, h: 2.4}],
  ],
  'herengracht-441-453': [
    [{kind: 'door', w: 1.1, h: 2.05, leaf: '#5a2a1c'}],
    [{kind: 'door', w: 0.95, h: 1.7}],
  ],
  'herengracht-448-456': [
    [{kind: 'iron', w: 1.3, h: 1.9}],
    [{kind: 'doors', w: 1.55, h: 1.9}],
  ],
  'herengracht-458-460': [
    [{kind: 'iron', w: 1.6, h: 2}],
    [{kind: 'iron', w: 1.5, h: 1.9}],
  ],
  'herengracht-464-474': [
    [{kind: 'doors', w: 1.45, h: 1.9}],
  ],
  'herengracht-475': [
    [{kind: 'doors', w: 1.45, h: 2.05}],
  ],
  'herengracht-476': [
    [{kind: 'doors', w: 1.45, h: 2.2}],
  ],
  'herengracht-480': [
    [{kind: 'iron', w: 1.45, h: 2.3}],
  ],
  'herengracht-487-491': [
    [{kind: 'iron', w: 1.3, h: 2.05}],
    [{kind: 'doors', w: 1.3, h: 1.9}],
  ],
  'herengracht-506-510': [
    [{kind: 'doors', w: 1.3, h: 1.8}],
    [{kind: 'lights', w: 0.95, h: 1.8}],
    [{kind: 'doors', w: 1.45, h: 1.8}],
  ],
  'herengracht-539-541': [
    [{kind: 'iron', w: 1.7, h: 2.3}],
    [{kind: 'door', w: 1.1, h: 1.8}],
  ],
  'herengracht-551-561': [
    [{kind: 'iron', w: 1.2, h: 1.9}],
    [{kind: 'iron', w: 1.2, h: 1.7}],
    [{kind: 'door', w: 1.1, h: 1.9}],
    [],
    [],
  ],
  'herengracht-563-567': [
    [{kind: 'iron', w: 1.3, h: 1.8}],
    [{kind: 'iron', w: 1.45, h: 2.05}],
  ],
  'herengracht-574-584': [
    [{kind: 'lights', w: 1.1, h: 1.9}],
  ],
  'herengracht-581-585': [
    [{kind: 'iron', w: 1.2, h: 1.9}],
  ],
  'herengracht-607-615': [
    [{kind: 'door', w: 1, h: 1.7}],
    [{kind: 'doors', w: 1.2, h: 1.8}],
  ],
  'herengracht-623-627': [
    [{kind: 'doors', w: 1.3, h: 1.45}],
  ],
  'keizersgracht-133-149': [
    [],
    [{kind: 'doors', w: 1.1, h: 1.55}],
    [{kind: 'bars', w: 1.1, h: 0.95, y: 0.5}],
    [],
    [{kind: 'bars', w: 0.85, h: 0.85, y: 0.25}],
    [],
    [],
    [{kind: 'doors', w: 1.1, h: 1.1}],
    [],
  ],
  'keizersgracht-160-172': [[], [], [], []],
  'keizersgracht-181-183': [[]],
  'keizersgracht-202-206': [[], []],
  'keizersgracht-208-216': [
    [{kind: 'lights', w: 1.1, h: 1.8}],
    [{kind: 'door', w: 0.85, h: 1.8}],
    [],
    [{kind: 'bars', w: 0.95, h: 0.9, y: 0.25}],
    [],
  ],
  'keizersgracht-247-263': [
    [],
    [],
    [],
    [{kind: 'doors', w: 1.1, h: 1.45}],
    [],
    [],
    [],
  ],
  'keizersgracht-280-294': [
    [{kind: 'bars', w: 1.45, h: 1.2, y: 0.5}],
    [{kind: 'panes', w: 1.3, h: 0.6, y: 1.1}],
    [],
    [],
    [],
    [],
    [],
  ],
  'keizersgracht-328-332': [[], []],
  'keizersgracht-337-343': [
    [{kind: 'bars', w: 0.95, h: 0.5, y: 0.35}],
    [{kind: 'bars', w: 0.95, h: 0.5, y: 0.35}],
    [{kind: 'bars', w: 0.95, h: 0.35, y: 0.5}],
    [{kind: 'bars', w: 1.3, h: 0.85, y: 0.35}],
  ],
  'keizersgracht-345-349': [[]],
  'keizersgracht-351-355': [
    [{kind: 'bars', w: 0.85, h: 0.5, y: 0.35}],
  ],
  'keizersgracht-370-376': [
    [{kind: 'iron', w: 1.45, h: 1.8}],
  ],
  'keizersgracht-385-397': [
    [{kind: 'iron1', w: 1.1, h: 1.9}],
    [],
    [{kind: 'iron', w: 1.3, h: 1.8, leaf: '#7a1f26'}],
    [{kind: 'iron1', w: 0.95, h: 1.9}],
    [{kind: 'door', w: 0.9, h: 1.8}],
    [{kind: 'door', w: 0.95, h: 1.9}],
  ],
  'keizersgracht-390-396': [[], [], []],
  'keizersgracht-403-409': [
    [{kind: 'bars', w: 1.45, h: 0.85, y: 0.5}],
    [{kind: 'panes', w: 1.45, h: 1.1, y: 0.25}],
  ],
  'keizersgracht-406-416': [[], []],
  'keizersgracht-421-429': [
    [{kind: 'door', w: 0.7, h: 1.3}],
    [],
  ],
  'keizersgracht-431-453': [
    [],
    [{kind: 'door', w: 1.1, h: 1.9}],
    [{kind: 'doors', w: 1.7, h: 2.05}],
    [],
    [{kind: 'iron', w: 1.45, h: 1.8}],
    [{kind: 'doors', w: 1.3, h: 1.55}],
  ],
  'keizersgracht-463-465': [[], []],
  'keizersgracht-464-484': [
    [{kind: 'doors', w: 1.3, h: 1.8}],
    [{kind: 'iron', w: 1.3, h: 1.8}],
    [{kind: 'doors', w: 1.45, h: 1.8}],
    [],
  ],
  'keizersgracht-486-506': [
    [{kind: 'door', w: 0.95, h: 1.2}],
    [{kind: 'doors', w: 1.1, h: 1.3}],
    [{kind: 'door', w: 0.95, h: 1.7}],
    [],
  ],
  'keizersgracht-514-524': [
    [],
    [{kind: 'bars', w: 1.1, h: 1.1, y: 0.25}],
    [{kind: 'door', w: 0.95, h: 1.55}],
    [{kind: 'door', w: 1.1, h: 1.7}],
  ],
  'keizersgracht-529-537': [
    [{kind: 'iron', w: 1.3, h: 1.9}],
    [{kind: 'iron1', w: 0.95, h: 1.9}],
    [{kind: 'iron1', w: 0.85, h: 1.7}],
  ],
  'keizersgracht-536-540': [
    [{kind: 'doors', w: 1.2, h: 1.8}],
    [{kind: 'doors', w: 1.2, h: 1.7}],
    [{kind: 'iron', w: 1.45, h: 1.8}],
  ],
  'keizersgracht-542-548': [
    [],
    [{kind: 'door', w: 0.95, h: 1.7}],
    [],
    [{kind: 'bars', w: 0.95, h: 0.95, y: 0.35}],
  ],
  'keizersgracht-550-558': [
    [{kind: 'doors', w: 1.55, h: 1.9}],
    [],
  ],
  'keizersgracht-557-565': [
    [{kind: 'iron1', w: 0.95, h: 1.55}],
    [{kind: 'door', w: 0.95, h: 1.45, t: -0.85}, {kind: 'door', w: 0.95, h: 1.45, t: 0.85}],
    [{kind: 'doors', w: 1.15, h: 1.55}],
  ],
  'keizersgracht-574-590': [[], [], []],
  'keizersgracht-596': [
    [{kind: 'bars', w: 1.1, h: 0.6, y: 0.5}],
  ],
  'keizersgracht-598-602': [
    [{kind: 'iron1', w: 1.1, h: 1.9}],
    [{kind: 'doors', w: 1.2, h: 1.3}],
    [{kind: 'door', w: 0.95, h: 1.45}],
  ],
  'keizersgracht-640-646': [
    [{kind: 'door', w: 0.95, h: 1.8}],
  ],
  'keizersgracht-662-668': [
    [{kind: 'doors', w: 1.55, h: 1.9}],
    [],
  ],
  'keizersgracht-699-705': [
    [{kind: 'doors', w: 1.3, h: 1.7}],
    [],
  ],
  'keizersgracht-778-788': [
    [{kind: 'doors', w: 1.3, h: 2.3}],
    [{kind: 'iron1', w: 1.1, h: 2.05}],
  ],
  'keizersgracht-790-802': [[]],
  'kloveniersburgwal-39-45': [
    [{kind: 'doors', w: 1.2, h: 1.3}],
    [{kind: 'panes', w: 1.2, h: 0.95, y: 0.3}],
    [{kind: 'bars', w: 1.3, h: 1.1, y: 0.2}],
  ],
  'kloveniersburgwal-47-55': [
    [],
    [{kind: 'bars', w: 0.85, h: 0.55, y: 0.4}],
  ],
  'korte-prinsengracht-97-101': [
    [{kind: 'doors', w: 0.95, h: 1.45}],
  ],
  'nieuwezijds-voorburgwal-159-177': [[], [], []],
  'oudezijds-achterburgwal-133-149': [
    [{kind: 'door', w: 0.85, h: 1.5}],
    [],
    [{kind: 'bars', w: 0.95, h: 0.85, y: 0.35}],
    [],
  ],
  'oudezijds-achterburgwal-74-82': [[], [], []],
  'prins-hendrikkade-142-152': [[], [], [], []],
  'prins-hendrikkade-171-175': [
    [{kind: 'doors', w: 1.2, h: 1.8}],
    [{kind: 'door', w: 0.95, h: 1.8}],
    [{kind: 'doors', w: 1.3, h: 1.9}],
    [{kind: 'bars', w: 1.3, h: 1.2, y: 0.1}],
    [{kind: 'doors', w: 0.95, h: 1.55}],
  ],
  'prinsengracht-1049-1053': [[]],
  'prinsengracht-164-168': [[]],
  'prinsengracht-249-253': [
    [],
    [{kind: 'door', w: 0.85, h: 1.3, t: -0.6}],
    [{kind: 'door', w: 0.85, h: 1.7}],
  ],
  'prinsengracht-299-309': [[], [], [], []],
  'prinsengracht-318-332': [
    [{kind: 'door', w: 0.85, h: 1.8, t: 0.5}],
  ],
  'prinsengracht-336-350': [[], [], []],
  'prinsengracht-355-357': [[]],
  'prinsengracht-375-411': [
    [],
    [{kind: 'door', w: 0.85, h: 1.2}],
    [],
  ],
  'prinsengracht-382-398': [[]],
  'prinsengracht-457-461': [
    [{kind: 'bars', w: 1.1, h: 0.95, y: 0.1}],
  ],
  'prinsengracht-499': [[]],
  'prinsengracht-505-509': [
    [{kind: 'door', w: 1.1, h: 1.8}],
    [{kind: 'door', w: 0.95, h: 1.55}],
    [{kind: 'doors', w: 1.55, h: 1.8}],
  ],
  'prinsengracht-525-531': [
    [{kind: 'door', w: 1.1, h: 1.8}],
  ],
  'prinsengracht-533-551': [
    [{kind: 'door', w: 0.85, h: 1.7}],
  ],
  'prinsengracht-558-562': [[]],
  'prinsengracht-571-573': [
    [{kind: 'bars', w: 0.95, h: 1.1, y: 0.25}],
  ],
  'prinsengracht-578-580': [
    [{kind: 'bars', w: 1.1, h: 0.95, y: 0.35}],
  ],
  'prinsengracht-646-652-vijzelgracht-1-7': [[], [], []],
  'prinsengracht-652-670': [
    [{kind: 'iron1', w: 0.95, h: 1.7}],
    [],
    [{kind: 'door', w: 0.95, h: 1.55, leaf: '#4a1d1d'}],
    [{kind: 'door', w: 0.95, h: 1.8}],
    [{kind: 'door', w: 0.95, h: 1.7}],
  ],
  'prinsengracht-672-686': [
    [],
    [{kind: 'doors', w: 1.3, h: 1.7}],
    [{kind: 'doors', w: 1.7, h: 1.55}],
    [{kind: 'doors', w: 1.45, h: 1.9}],
  ],
  'prinsengracht-677-693': [
    [{kind: 'doors', w: 1.55, h: 1.45}],
    [{kind: 'doors', w: 1.55, h: 1.3}],
    [{kind: 'doors', w: 1.45, h: 1.3}],
    [{kind: 'doors', w: 1.3, h: 1.3}],
    [{kind: 'doors', w: 1.45, h: 1.3}],
    [{kind: 'iron', w: 1.2, h: 1.3}],
    [{kind: 'doors', w: 1.2, h: 1.2}],
    [{kind: 'iron1', w: 0.95, h: 1.8}],
  ],
  'prinsengracht-791-807': [
    [{kind: 'door', w: 0.95, h: 1.7}],
  ],
  'prinsengracht-809-813': [[]],
  'prinsengracht-955-957': [
    [{kind: 'bars', w: 0.6, h: 0.95, y: 0.1}],
  ],
  'singel-133-149': [[]],
  'singel-162-182': [
    [{kind: 'bars', w: 1.3, h: 1.2, y: 0.6}],
  ],
  'singel-184-208': [
    [{kind: 'door', w: 0.95, h: 1.8}],
    [],
  ],
  'singel-20-34': [
    [{kind: 'door', w: 1.1, h: 1.8}],
    [],
    [],
    [],
    [{kind: 'bars', w: 1.2, h: 0.95, y: 0.3}],
    [],
    [{kind: 'doors', w: 1.7, h: 1.45}],
  ],
  'singel-238-240': [
    [{kind: 'bars', w: 1.1, h: 0.85, y: 0.35}],
  ],
  'singel-364-372': [
    [{kind: 'door', w: 0.95, h: 1.3}],
    [{kind: 'bars', w: 1.45, h: 0.95, y: 0.25}],
    [{kind: 'panes', w: 1.2, h: 0.85, y: 0.7}],
  ],
  'singel-374-388': [
    [],
    [],
    [{kind: 'bars', w: 1.2, h: 1.1, y: 0.35}],
  ],
  'singel-387-401': [[], [], [], [], []],
  'singel-390-408': [
    [],
    [],
    [{kind: 'doors', w: 1.3, h: 1.7}],
  ],
  'singel-413-419': [
    [{kind: 'bars', w: 1.3, h: 0.7, y: 0.5}],
  ],
  'singel-448-450': [[]],
  'singel-480-500': [[], [], [], []],
  'singel-512-514': [[]],
};
