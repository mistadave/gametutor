import type { Database } from '@core/database.types';

type Enums = Database['public']['Enums'];
export type ProposalStatus = Enums['game_status'];

export interface GameMatch {
  qid: string;
  name: string;
  mainGenre: Enums['genre'];
  extraGenres: Enums['genre'][];
  platforms: Enums['platform'][];
  status: ProposalStatus | null;
}

export const PROPOSAL_STATUS_LABEL: Record<ProposalStatus, string> = {
  proposed: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};
