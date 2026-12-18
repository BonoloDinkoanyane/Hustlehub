import { formatCurrency } from '../formatCurrency';

export default function GigCard({ gig, children }) {
  return (
    <article className="card gig">
      <div className="gig-top">
        {gig.category ? (
          <span className="chip chip-category">
            <span className="chip-dot" aria-hidden="true" />
            {gig.category}
          </span>
        ) : (
          <span />
        )}
        <div className="price-tag">
          <span className="price">{formatCurrency(gig.price)}</span>
        </div>
      </div>
      <div className="gig-content">
        <h3>{gig.title}</h3>
        <p className="desc">{gig.description}</p>
      </div>
      <div className="actions">{children}</div>
    </article>
  );
}