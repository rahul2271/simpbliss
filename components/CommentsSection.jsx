import CommentForm from './CommentForm';

const fmt = (d) => { try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };

// Approved comments + the form. Comments are moderated in Shopify (see SHOPIFY-SETUP.md).
export default function CommentsSection({ articleKey, comments = [] }) {
  return (
    <section id="comments" aria-labelledby="comments-title" className="mt-16 md:mt-24 pt-10 border-t border-[#15091C]/10">
      <h2 id="comments-title" className="font-serif text-3xl md:text-5xl leading-[1.05] tracking-tight text-[#15091C] mb-8">
        {comments.length > 0 ? `${comments.length} comment${comments.length > 1 ? 's' : ''}` : 'Comments'}
      </h2>

      {comments.length > 0 ? (
        <ul className="space-y-8 mb-14">
          {comments.map((c, i) => (
            <li key={i} className="flex gap-4">
              <span className="w-11 h-11 shrink-0 rounded-full bg-[#15091C] text-[#D9BE94] font-serif text-xl flex items-center justify-center" aria-hidden="true">{c.name.charAt(0).toUpperCase()}</span>
              <div className="min-w-0">
                <p className="text-[14px] text-[#15091C]">
                  <span className="font-medium">{c.name}</span>
                  {c.created && <span className="text-[12px] text-[#15091C]/65 ml-3">{fmt(c.created)}</span>}
                </p>
                <p className="mt-1.5 text-[15px] leading-[1.8] text-[#15091C]/85 whitespace-pre-wrap break-words">{c.comment}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-[#15091C]/75 mb-10">No comments yet. Be the first to share your thoughts.</p>
      )}

      <div className="bg-white border border-[#15091C]/10 p-6 md:p-10">
        <h3 className="font-serif text-2xl md:text-3xl text-[#15091C] mb-6">Leave a comment</h3>
        <CommentForm articleKey={articleKey} />
      </div>
    </section>
  );
}
