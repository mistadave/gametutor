import { withSupabase } from '@supabase/server';

import { handleProposal } from './handler.ts';
import { wikidata } from './wikidata.ts';

const source = wikidata();

export default {
  fetch: withSupabase({ auth: 'user' }, (request, context) => handleProposal(request, context, source)),
};
