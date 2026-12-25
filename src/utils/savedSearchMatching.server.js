import "server-only";
import SavedSearch from "@/models/SavedSearch";
import SavedSearchMatch from "@/models/SavedSearchMatch";
import connectDB from "@/utils/connectDB";
import {
  buildSavedSearchPublicationFilter,
  isPublishableListing,
} from "@/utils/savedSearches.mjs";

const INSERT_BATCH_SIZE = 200;

function isDuplicateOnlyError(error) {
  const writeErrors = error?.writeErrors || error?.result?.getWriteErrors?.();
  return (
    Array.isArray(writeErrors) &&
    writeErrors.length > 0 &&
    writeErrors.every((writeError) => writeError.code === 11000)
  );
}

export async function recordPublishedListingMatches(listing) {
  if (!isPublishableListing(listing)) return { recorded: 0 };
  await connectDB();
  const filter = buildSavedSearchPublicationFilter(listing);
  const cursor = SavedSearch.find(filter).select("_id userId").lean().cursor();
  let batch = [];
  let recorded = 0;

  const insertBatch = async () => {
    if (!batch.length) return;
    try {
      const inserted = await SavedSearchMatch.insertMany(batch, {
        ordered: false,
      });
      recorded += inserted.length;
    } catch (error) {
      if (!isDuplicateOnlyError(error)) throw error;
      recorded += Math.max(
        0,
        batch.length -
          (error.writeErrors || error.result.getWriteErrors()).length,
      );
    }
    batch = [];
  };

  for await (const search of cursor) {
    batch.push({
      searchId: search._id,
      userId: search.userId,
      listingId: listing._id,
    });
    if (batch.length >= INSERT_BATCH_SIZE) await insertBatch();
  }
  await insertBatch();
  return { recorded };
}
